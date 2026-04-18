import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { getMyOrders } from "../../api/orders";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatPrice } from "../../utils/formatDate";

export default function RetailerDashboard() {
  usePageTitle("Retailer Dashboard");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getMyOrders();
      setOrders(res.data || []);
    } catch {
      setLoadError("Could not load your dashboard. Please try again.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalOrders = orders.length;
  const inTransit = useMemo(() => orders.filter((o) => o.status === "in_transit").length, [orders]);
  const delivered = useMemo(() => orders.filter((o) => o.status === "delivered").length, [orders]);

  const recentFive = useMemo(
    () => [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    [orders]
  );

  const goTrack = (order) => {
    const sid = order.shipment?._id;
    if (sid) navigate(`/retailer/track/${sid}`);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Welcome, {user?.name || "Retailer"}</h1>
        <p className="text-sm text-gray-500 sm:text-right">{formatDate(new Date())}</p>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading dashboard..." />
      ) : loadError ? (
        <div className="card border-red-100 bg-red-50 text-red-800 text-sm mb-6">{loadError}</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="stat-card border-l-4 border-amber-500 flex items-start gap-3">
              <span className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-gray-800">{totalOrders}</p>
              </div>
            </div>
            <div className="stat-card border-l-4 border-blue-500 flex items-start gap-3">
              <span className="rounded-lg bg-blue-100 p-2 text-blue-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">In Transit</p>
                <p className="text-2xl font-bold text-gray-800">{inTransit}</p>
              </div>
            </div>
            <div className="stat-card border-l-4 border-green-500 flex items-start gap-3">
              <span className="rounded-lg bg-green-100 p-2 text-green-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-gray-500">Delivered</p>
                <p className="text-2xl font-bold text-gray-800">{delivered}</p>
              </div>
            </div>
          </div>

          <section className="card mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Orders</h2>
            {recentFive.length === 0 ? (
              <p className="text-sm text-gray-500">No orders yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentFive.map((order) => (
                  <div key={order._id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-medium text-gray-800 truncate">{order.cropId?.name || "Crop"}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                      <span>{formatPrice(order.totalPrice)}</span>
                      <span className="text-gray-400">{formatDate(order.createdAt)}</span>
                      {order.shipment?._id && (
                        <button type="button" className="btn-secondary text-sm py-1 px-3" onClick={() => goTrack(order)}>
                          Track
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Link to="/retailer/orders" className="text-amber-700 font-medium text-sm hover:underline">
                View All Orders
              </Link>
            </div>
          </section>

          <div className="rounded-xl bg-gradient-to-r from-green-600 to-amber-500 text-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-md">
            <p className="text-lg font-semibold">Fresh crops available in the marketplace</p>
            <Link to="/retailer/marketplace" className="btn-secondary bg-white text-amber-800 border-0 hover:bg-amber-50 shrink-0 text-center">
              Browse Marketplace
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
