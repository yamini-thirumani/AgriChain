import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../../components/Toast";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { acceptShipment, getAvailableShipments } from "../../api/shipments";
import { formatPrice, timeAgo } from "../../utils/formatDate";

const formatRoute = (shipment) => {
  const f = shipment.orderId?.farmerId?.location;
  const r = shipment.orderId?.retailerId?.location;
  if (f?.district && r?.district) {
    return `${f.district} → ${r.district}`;
  }
  if (shipment.pickupAddress && shipment.deliveryAddress) {
    const a = String(shipment.pickupAddress).split(",")[0]?.trim();
    const b = String(shipment.deliveryAddress).split(",")[0]?.trim();
    return `${a} → ${b}`;
  }
  return "Route TBC";
};

export default function AvailableJobs() {
  usePageTitle("Available Jobs");
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [jobs, setJobs] = useState([]);
  const [lastFetch, setLastFetch] = useState(null);
  const [accepting, setAccepting] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getAvailableShipments();
      setJobs(res.data || []);
      setLastFetch(new Date());
    } catch {
      setLoadError("Could not load available jobs. Please try again.");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (shipmentId) => {
    setAccepting(shipmentId);
    try {
      await acceptShipment(shipmentId);
      setJobs((prev) => prev.filter((s) => s._id !== shipmentId));
      showToast("Job accepted! Head to pickup location.", "success");
      setTimeout(() => navigate(`/transporter/delivery/${shipmentId}`), 1500);
    } catch (err) {
      showToast(err?.response?.data?.message || "Could not accept job.", "error");
    } finally {
      setAccepting("");
    }
  };

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Available Delivery Jobs</h1>
          <p className="text-gray-500 mt-1">Pick up a job in your service region</p>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <button type="button" className="btn-secondary text-sm" onClick={load} disabled={loading}>
            Refresh
          </button>
          {lastFetch ? <span className="text-xs text-gray-400">Last updated: {timeAgo(lastFetch)}</span> : null}
        </div>
      </div>

      {loadError ? <div className="card border-red-100 bg-red-50 text-red-800 text-sm mb-4">{loadError}</div> : null}

      {loading ? (
        <LoadingSpinner message="Loading jobs..." />
      ) : !loadError && jobs.length === 0 ? (
        <EmptyState
          title="No jobs available right now"
          message="Check back soon. New delivery requests appear when farmers accept orders."
        />
      ) : !loadError ? (
        <div className="space-y-4">
          {jobs.map((shipment) => {
            const order = shipment.orderId;
            const crop = order?.cropId;
            const farmer = order?.farmerId;
            const qty = order?.quantity;
            const unit = crop?.unit || "units";
            return (
              <div key={shipment._id} className="card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{crop?.name || "Crop"}</h2>
                    <span className="badge bg-blue-100 text-blue-800 capitalize mt-1 inline-block">{crop?.type}</span>
                  </div>
                  <span className="text-sm font-medium text-blue-700">{formatRoute(shipment)}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-center text-sm">
                  <div className="flex gap-2 items-start">
                    <span className="text-blue-600 mt-0.5" aria-hidden>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Pickup</p>
                      <p className="text-gray-800">{shipment.pickupAddress}</p>
                    </div>
                  </div>
                  <div className="hidden md:flex justify-center text-gray-400 text-xl">→</div>
                  <div className="flex gap-2 items-start md:justify-end">
                    <span className="text-blue-600 mt-0.5" aria-hidden>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                      </svg>
                    </span>
                    <div className="md:text-right">
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Delivery</p>
                      <p className="text-gray-800">{shipment.deliveryAddress}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-sm text-gray-600 border-t border-gray-100 pt-3">
                  <span>
                    <span className="text-gray-400">Qty:</span> {qty} {unit}
                  </span>
                  <span>
                    <span className="text-gray-400">Order value:</span> {formatPrice(order?.totalPrice)}
                  </span>
                  <span>
                    <span className="text-gray-400">Farmer:</span> {farmer?.name}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn-primary w-full"
                  disabled={accepting === shipment._id}
                  onClick={() => handleAccept(shipment._id)}
                >
                  {accepting === shipment._id ? "Accepting…" : "Accept Job"}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
