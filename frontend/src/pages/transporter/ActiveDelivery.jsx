import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { addCheckpoint, getShipment } from "../../api/shipments";
import { getTrace } from "../../api/trace";
import { toAssetUrl } from "../../api/index";
import { useSocket } from "../../context/SocketContext";
import Toast from "../../components/Toast";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { formatDateTime, formatPrice } from "../../utils/formatDate";

const roleDotClass = {
  farmer: "bg-green-500",
  transporter: "bg-blue-500",
  retailer: "bg-amber-500",
  system: "bg-gray-400",
};

function ProgressSteps({ status }) {
  const steps = ["Picked Up", "In Transit", "Delivered"];
  let complete = 0;
  let pulse = -1;
  if (status === "pending" || status === "assigned") {
    complete = 0;
    pulse = 0;
  } else if (status === "picked_up") {
    complete = 1;
    pulse = 1;
  } else if (status === "in_transit") {
    complete = 2;
    pulse = 2;
  } else if (status === "delivered") {
    complete = 3;
    pulse = -1;
  }

  return (
    <div className="flex items-center justify-between gap-1 mb-6">
      {steps.map((label, i) => {
        let circleClass = "bg-gray-200 border-2 border-gray-300";
        if (i < complete) {
          circleClass = "bg-blue-600 border-2 border-blue-700";
        } else if (pulse === i) {
          circleClass = "bg-blue-500 border-2 border-blue-600 animate-pulse";
        }
        return (
          <div key={label} className="flex flex-col items-center flex-1 min-w-0">
            <div className={`w-9 h-9 rounded-full transition-colors ${circleClass}`} />
            <span className="text-[10px] sm:text-xs text-center text-gray-600 mt-2 leading-tight">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function nextStatusOptions(current) {
  if (current === "pending" || current === "assigned") {
    return [{ value: "picked_up", label: "Picked Up" }];
  }
  if (current === "picked_up") {
    return [
      { value: "in_transit", label: "In Transit" },
      { value: "delivered", label: "Delivered" },
    ];
  }
  if (current === "in_transit") {
    return [{ value: "delivered", label: "Delivered" }];
  }
  return [];
}

export default function ActiveDelivery() {
  usePageTitle("Active Delivery");
  const { shipmentId } = useParams();
  const { socket } = useSocket();
  const { toast, showToast, hideToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [shipment, setShipment] = useState(null);
  const [traceLog, setTraceLog] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState(false);

  const [statusPick, setStatusPick] = useState("");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const loadData = useCallback(async () => {
    if (!shipmentId) return;
    setLoading(true);
    setFetchError("");
    try {
      const shipRes = await getShipment(shipmentId);
      const ship = shipRes.data;
      setShipment(ship);
      if (ship?.qrId) {
        const traceRes = await getTrace(ship.qrId);
        setTraceLog(traceRes.data?.traceLog || null);
      } else {
        setTraceLog(null);
      }
      const opts = nextStatusOptions(ship?.currentStatus);
      setStatusPick(opts[0]?.value || "");
    } catch {
      setShipment(null);
      setTraceLog(null);
      setFetchError("Unable to load this shipment. Check that you are assigned to this delivery.");
    } finally {
      setLoading(false);
    }
  }, [shipmentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!shipment) return;
    const opts = nextStatusOptions(shipment.currentStatus);
    setStatusPick(opts[0]?.value || "");
  }, [shipment?.currentStatus]);

  useEffect(() => {
    if (!socket || !shipmentId) return undefined;
    const handler = (payload) => {
      if (payload?.shipmentId && String(payload.shipmentId) === String(shipmentId)) {
        setBanner(true);
        loadData();
      }
    };
    socket.on("delivery:update", handler);
    return () => socket.off("delivery:update", handler);
  }, [socket, shipmentId, loadData]);

  useEffect(() => {
    if (!banner) return undefined;
    const t = setTimeout(() => setBanner(false), 4000);
    return () => clearTimeout(t);
  }, [banner]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const events = useMemo(() => {
    const list = traceLog?.events || [];
    return [...list].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [traceLog]);

  const order = shipment?.orderId;
  const crop = order?.cropId;
  const farmer = order?.farmerId;
  const retailer = order?.retailerId;

  const completionTime = useMemo(() => {
    if (!shipment || shipment.currentStatus !== "delivered") return null;
    const lastCp = shipment.checkpoints?.length
      ? shipment.checkpoints[shipment.checkpoints.length - 1]
      : null;
    return lastCp?.timestamp || shipment.updatedAt;
  }, [shipment]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!shipmentId || !statusPick) return;
    const trimmed = note.trim();
    if (!trimmed) {
      setNoteError("Condition note is required.");
      return;
    }
    if (trimmed.length < 10) {
      setNoteError("Condition note must be at least 10 characters.");
      return;
    }
    setNoteError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("status", statusPick);
      fd.append("note", trimmed);
      if (photoFile) fd.append("photo", photoFile);
      await addCheckpoint(shipmentId, fd);
      setNote("");
      setPhotoFile(null);
      showToast("Checkpoint logged successfully", "success");
      await loadData();
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to log checkpoint.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading delivery…" />;
  }

  if (fetchError && (!shipment || !order)) {
    return <EmptyState title="Could not load shipment" message={fetchError} />;
  }

  if (!shipment || !order) {
    return <EmptyState title="Shipment not found" message="Check the link from your dashboard or jobs list." />;
  }

  const isDone = shipment.currentStatus === "delivered";
  const statusOptions = nextStatusOptions(shipment.currentStatus);

  if (isDone) {
    return (
      <div>
        <div className="max-w-lg mx-auto text-center card py-10 px-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center mb-4">
            <svg className="w-9 h-9 text-green-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">This delivery has been completed</h1>
          <p className="text-gray-600 mb-6">
            {crop?.name} · {shipment.pickupAddress} → {shipment.deliveryAddress}
          </p>
          {completionTime && (
            <p className="text-sm text-gray-500 mb-6">Completed {formatDateTime(completionTime)}</p>
          )}
          <Link to="/transporter/dashboard" className="btn-primary inline-block">
            View All Deliveries
          </Link>
        </div>

        <section className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Journey timeline</h2>
          {events.length === 0 ? (
            <p className="text-sm text-gray-500">No events recorded.</p>
          ) : (
            <div className="relative pl-6">
              <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gray-200" aria-hidden />
              <ul className="space-y-6">
                {events.map((ev, idx) => {
                  const role = String(ev.role || "").toLowerCase();
                  const dot = roleDotClass[role] || roleDotClass.system;
                  return (
                    <li key={`${ev.timestamp}-${idx}`} className="relative flex gap-3">
                      <span className={`absolute left-[-18px] top-1.5 w-3 h-3 rounded-full ${dot} ring-4 ring-white`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900">{ev.actor}</span>
                          <span className="badge bg-gray-100 text-gray-600 capitalize">{role || "system"}</span>
                        </div>
                        <p className="font-semibold text-gray-800">{ev.action}</p>
                        {ev.note ? <p className="text-sm text-gray-500 mt-1">{ev.note}</p> : null}
                        <p className="text-xs text-gray-400 mt-1">{formatDateTime(ev.timestamp)}</p>
                        {ev.photoUrl && (
                          <img
                            src={toAssetUrl(ev.photoUrl)}
                            alt=""
                            className="mt-2 h-16 w-16 rounded-lg object-cover border border-gray-200"
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      {banner && (
        <div className="mb-4 rounded-lg bg-green-100 text-green-800 text-sm font-medium px-4 py-2 border border-green-200">
          Shipment updated!
        </div>
      )}

      <h1 className="text-2xl font-bold text-gray-800 mb-6">Active delivery</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 border-b border-gray-100 pb-2">Delivery details</h2>
          <div>
            <p className="text-2xl font-bold text-gray-900">{crop?.name}</p>
            <span className="badge bg-blue-100 text-blue-800 capitalize mt-1 inline-block">{crop?.type}</span>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Farmer</p>
            <p className="font-medium">{farmer?.name}</p>
            <p className="text-sm text-gray-600">
              {farmer?.location?.district}, {farmer?.location?.state}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Retailer</p>
            <p className="font-medium">{retailer?.name}</p>
            <p className="text-sm text-gray-600">
              {retailer?.location?.district}, {retailer?.location?.state}
            </p>
          </div>
          <div className="flex gap-2 items-start text-sm">
            <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div>
              <p className="text-xs text-gray-500">Pickup</p>
              <p>{shipment.pickupAddress}</p>
            </div>
          </div>
          <div className="flex gap-2 items-start text-sm">
            <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
            </svg>
            <div>
              <p className="text-xs text-gray-500">Delivery</p>
              <p>{shipment.deliveryAddress}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-600">Current status</span>
            <StatusBadge status={shipment.currentStatus} />
          </div>
          {shipment.estimatedDelivery && (
            <p className="text-sm text-gray-600">
              Estimated delivery: <span className="font-medium">{formatDateTime(shipment.estimatedDelivery)}</span>
            </p>
          )}
          <p className="text-sm text-gray-700">
            Order: <span className="font-semibold">{order.quantity}</span> {crop?.unit || "units"} ·{" "}
            <span className="font-semibold">{formatPrice(order.totalPrice)}</span>
          </p>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Log a Checkpoint</h2>
          <ProgressSteps status={shipment.currentStatus} />

          {statusOptions.length === 0 ? (
            <p className="text-sm text-gray-500">No further checkpoints available.</p>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Next status</label>
                <select
                  className="input-field"
                  value={statusPick}
                  onChange={(e) => setStatusPick(e.target.value)}
                  required
                >
                  {statusOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Condition note</label>
            <textarea
              className="input-field min-h-[100px]"
              required
              placeholder="Describe the condition of the goods..."
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setNoteError("");
              }}
            />
            {noteError ? <p className="text-sm text-red-600 mt-1">{noteError}</p> : null}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Photo (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input-field py-2"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                />
                {photoPreview && (
                  <img src={photoPreview} alt="Preview" className="mt-3 max-h-40 rounded-lg border border-gray-200 object-contain" />
                )}
              </div>
              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? "Saving…" : "Log Checkpoint"}
              </button>
            </form>
          )}
        </div>
      </div>

      <section className="card">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Journey timeline</h2>
        {events.length === 0 ? (
          <p className="text-sm text-gray-500">No events yet.</p>
        ) : (
          <div className="relative pl-6">
            <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gray-200" aria-hidden />
            <ul className="space-y-6">
              {events.map((ev, idx) => {
                const role = String(ev.role || "").toLowerCase();
                const dot = roleDotClass[role] || roleDotClass.system;
                return (
                  <li key={`${ev.timestamp}-${idx}`} className="relative flex gap-3">
                    <span className={`absolute left-[-18px] top-1.5 w-3 h-3 rounded-full ${dot} ring-4 ring-white`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{ev.actor}</span>
                        <span className="badge bg-gray-100 text-gray-600 capitalize">{role || "system"}</span>
                      </div>
                      <p className="font-semibold text-gray-800">{ev.action}</p>
                      {ev.note ? <p className="text-sm text-gray-500 mt-1">{ev.note}</p> : null}
                      <p className="text-xs text-gray-400 mt-1">{formatDateTime(ev.timestamp)}</p>
                      {ev.photoUrl && (
                        <img
                          src={toAssetUrl(ev.photoUrl)}
                          alt=""
                          className="mt-2 h-16 w-16 rounded-lg object-cover border border-gray-200"
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
