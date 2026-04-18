import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAvailableShipments, getMyShipments } from "../../api/shipments";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate, formatDateTime } from "../../utils/formatDate";

export default function TransporterDashboard() {
  usePageTitle("Transporter Dashboard");
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [availableCount, setAvailableCount] = useState(0);
  const [myShipments, setMyShipments] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [availRes, mineRes] = await Promise.all([getAvailableShipments(), getMyShipments()]);
      setAvailableCount((availRes.data || []).length);
      setMyShipments(mineRes.data || []);
    } catch {
      setLoadError("Could not load dashboard data. Please refresh.");
      setAvailableCount(0);
      setMyShipments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeCount = useMemo(
    () => myShipments.filter((s) => s.currentStatus !== "delivered").length,
    [myShipments]
  );

  const completedCount = useMemo(
    () => myShipments.filter((s) => s.currentStatus === "delivered").length,
    [myShipments]
  );

  const activeDelivery = useMemo(() => {
    const active = myShipments.filter((s) => s.currentStatus !== "delivered");
    if (active.length === 0) return null;
    return active.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
  }, [myShipments]);

  const recentCompleted = useMemo(() => {
    const done = myShipments.filter((s) => s.currentStatus === "delivered");
    return [...done]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 3);
  }, [myShipments]);

  const cropName = (s) => s.orderId?.cropId?.name || "Crop";
  const cropType = (s) => s.orderId?.cropId?.type || "";

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Welcome, {user?.name || "Transporter"}</h1>
        <p className="text-sm text-gray-500 sm:text-right">{formatDate(new Date())}</p>
      </div>

      {loadError ? <div className="card border-red-100 bg-red-50 text-red-800 text-sm mb-4">{loadError}</div> : null}

      {loading ? (
        <LoadingSpinner message="Loading dashboard..." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="stat-card border-l-4 border-blue-500 flex items-start gap-3">
              <span className="rounded-lg bg-blue-100 p-2 text-blue-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">Available Jobs</p>
                <p className="text-2xl font-bold text-gray-800">{availableCount}</p>
              </div>
            </div>
            <div className="stat-card border-l-4 border-amber-500 flex items-start gap-3">
              <span className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">Active Delivery</p>
                <p className="text-2xl font-bold text-gray-800">{activeCount}</p>
              </div>
            </div>
            <div className="stat-card border-l-4 border-green-500 flex items-start gap-3">
              <span className="rounded-lg bg-green-100 p-2 text-green-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">Completed Deliveries</p>
                <p className="text-2xl font-bold text-gray-800">{completedCount}</p>
              </div>
            </div>
          </div>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Current Active Delivery</h2>
            {!activeDelivery ? (
              <EmptyState
                title="No active delivery"
                message="Accept a job from available listings to start a route."
                actionLabel="View Available Jobs"
                onAction={() => navigate("/transporter/jobs")}
              />
            ) : (
              <div className="card space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">{cropName(activeDelivery)}</h3>
                  <span className="badge bg-blue-100 text-blue-800 capitalize">{cropType}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
                  <span>{activeDelivery.pickupAddress}</span>
                  <span className="text-gray-400">→</span>
                  <span>{activeDelivery.deliveryAddress}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={activeDelivery.currentStatus} />
                  <Link to={`/transporter/delivery/${activeDelivery._id}`} className="btn-primary text-sm py-2 px-4">
                    Update Delivery
                  </Link>
                </div>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Completions</h2>
            {recentCompleted.length === 0 ? (
              <p className="text-sm text-gray-500">No completed deliveries yet.</p>
            ) : (
              <div className="space-y-3">
                {recentCompleted.map((s) => (
                  <div key={s._id} className="card flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-800">{cropName(s)}</p>
                      <p className="text-sm text-gray-500">{s.deliveryAddress}</p>
                      <p className="text-xs text-gray-400 mt-1">{formatDateTime(s.updatedAt)}</p>
                    </div>
                    <span className="badge bg-green-100 text-green-800">Delivered</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
