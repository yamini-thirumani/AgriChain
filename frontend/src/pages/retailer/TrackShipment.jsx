import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { getTrace } from "../../api/trace";
import { getShipment } from "../../api/shipments";
import { toAssetUrl } from "../../api/index";
import { useSocket } from "../../context/SocketContext";
import FreshnessBar from "../../components/FreshnessBar";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import StatusBadge from "../../components/StatusBadge";
import QRModal from "../../components/QRModal";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDateTime } from "../../utils/formatDate";

const roleDotClass = {
  farmer: "bg-green-500",
  transporter: "bg-blue-500",
  retailer: "bg-amber-500",
  system: "bg-gray-400",
};

export default function TrackShipment() {
  usePageTitle("Track Shipment");
  const { shipmentId } = useParams();
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [shipment, setShipment] = useState(null);
  const [traceLog, setTraceLog] = useState(null);
  const [updateBanner, setUpdateBanner] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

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
    } catch {
      setShipment(null);
      setTraceLog(null);
      setFetchError("Unable to load shipment details. You may not have access or the link is invalid.");
    } finally {
      setLoading(false);
    }
  }, [shipmentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket || !shipmentId) return undefined;
    const handler = (payload) => {
      if (payload?.shipmentId && String(payload.shipmentId) === String(shipmentId)) {
        setUpdateBanner(true);
        loadData();
      }
    };
    socket.on("delivery:update", handler);
    return () => {
      socket.off("delivery:update", handler);
    };
  }, [socket, shipmentId, loadData]);

  useEffect(() => {
    if (!updateBanner) return undefined;
    const t = setTimeout(() => setUpdateBanner(false), 4000);
    return () => clearTimeout(t);
  }, [updateBanner]);

  const events = useMemo(() => {
    const list = traceLog?.events || [];
    return [...list].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [traceLog]);

  const order = shipment?.orderId;
  const crop = order?.cropId;
  const farmer = order?.farmerId;
  const transporter = shipment?.transporterId;
  const consumerTraceUrl =
    typeof window !== "undefined" && shipment?.qrId ? `${window.location.origin}/trace/${shipment.qrId}` : "";

  if (loading) {
    return <LoadingSpinner message="Loading shipment…" />;
  }

  if (fetchError && (!shipment || !order)) {
    return <EmptyState title="Could not load shipment" message={fetchError} />;
  }

  if (!shipment || !order) {
    return <EmptyState title="Shipment not found" message="Check the link or open Track from your orders list." />;
  }

  return (
    <div>
      {updateBanner && (
        <div className="mb-4 rounded-lg bg-green-100 text-green-800 text-sm font-medium px-4 py-2 border border-green-200">
          Shipment updated!
        </div>
      )}

      <h1 className="text-2xl font-bold text-gray-800 mb-6">Track shipment</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 border-b border-gray-100 pb-2">Shipment summary</h2>
          <div>
            <p className="text-xl font-bold text-gray-900">{crop?.name}</p>
            <span className="badge bg-amber-100 text-amber-800 capitalize mt-1 inline-block">{crop?.type}</span>
          </div>
          <div>
            <p className="text-sm text-gray-500">Farmer</p>
            <p className="font-medium text-gray-800">{farmer?.name}</p>
            <p className="text-sm text-gray-600">
              {farmer?.location?.district}, {farmer?.location?.state}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Transporter</p>
            {transporter?.name ? (
              <>
                <p className="font-medium text-gray-800">{transporter.name}</p>
                {transporter.vehicleDetails && <p className="text-sm text-gray-600">{transporter.vehicleDetails}</p>}
              </>
            ) : (
              <p className="text-sm text-gray-500">Not assigned yet</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
            <span className="font-medium">{shipment.pickupAddress}</span>
            <span className="text-gray-400">→</span>
            <span className="font-medium">{shipment.deliveryAddress}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-gray-600">Current status</span>
            <StatusBadge status={shipment.currentStatus} />
          </div>
          {shipment.estimatedDelivery && (
            <p className="text-sm text-gray-600">
              Estimated delivery: <span className="font-medium">{formatDateTime(shipment.estimatedDelivery)}</span>
            </p>
          )}
          <div>
            <p className="text-sm text-gray-600 mb-1">Freshness</p>
            <FreshnessBar score={shipment.cropFreshness ?? 0} />
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Shipment Journey</h2>
          {events.length === 0 ? (
            <EmptyState title="No journey events yet" message="Updates will appear as the shipment moves." />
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
        </div>
      </div>

      <section className="card">
        <h2 className="text-xl font-semibold text-gray-800">Batch QR Code</h2>
        <p className="text-sm text-gray-500 mt-1">Display this at your store for consumer traceability</p>
        {shipment.qrCodeUrl ? (
          <div className="mt-6 flex flex-col md:flex-row gap-6 items-start">
            <button type="button" className="focus:outline-none focus:ring-2 ring-amber-300 rounded-lg" onClick={() => setQrOpen(true)}>
              <img
                src={toAssetUrl(shipment.qrCodeUrl)}
                alt="Batch QR"
                className="w-48 h-48 object-contain bg-gray-50 rounded-lg border border-gray-200 p-2"
              />
            </button>
            <div className="space-y-3 flex-1 min-w-0">
              <button type="button" className="btn-primary" onClick={() => window.open(toAssetUrl(shipment.qrCodeUrl), "_blank")}>
                Download QR
              </button>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Consumer trace URL</p>
                <p className="text-sm text-amber-800 break-all mt-1">{consumerTraceUrl}</p>
              </div>
              <button type="button" className="btn-secondary text-sm" onClick={() => setQrOpen(true)}>
                Open QR modal
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 mt-4">No QR has been generated for this shipment.</p>
        )}
      </section>

      <QRModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        qrCodeUrl={shipment.qrCodeUrl}
        qrId={shipment.qrId}
        consumerTraceUrl={consumerTraceUrl}
      />
    </div>
  );
}
