import { useCallback, useEffect, useMemo, useState } from "react";
import { getMandiPrice, getMyCrops } from "../../api/crops";
import { acceptOrder, getMyOrders, rejectOrder } from "../../api/orders";
import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/Toast";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { formatDateTime, formatPrice } from "../../utils/formatDate";

const mandiTypes = ["vegetable", "fruit", "grain", "spice", "other"];

export default function FarmerDashboard() {
  usePageTitle("Farmer Dashboard");
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [mandiLoading, setMandiLoading] = useState(true);
  const [mandiError, setMandiError] = useState("");
  const [crops, setCrops] = useState([]);
  const [orders, setOrders] = useState([]);
  const [mandi, setMandi] = useState([]);
  const [rejectOpen, setRejectOpen] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFieldError, setRejectFieldError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError("");
    try {
      const [cropRes, orderRes] = await Promise.all([getMyCrops(), getMyOrders()]);
      setCrops(cropRes.data || []);
      setOrders(orderRes.data || []);
    } catch {
      setDashboardError("Could not load your dashboard data. Please refresh the page.");
      setCrops([]);
      setOrders([]);
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const loadMandi = useCallback(async () => {
    setMandiLoading(true);
    setMandiError("");
    try {
      const results = await Promise.all(mandiTypes.map((type) => getMandiPrice(type)));
      setMandi(results.map((result) => result.data));
    } catch {
      setMandiError("Unable to load mandi prices right now.");
      setMandi([]);
    } finally {
      setMandiLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadMandi();
  }, [loadDashboard, loadMandi]);

  const pendingOrders = useMemo(() => orders.filter((order) => order.status === "pending"), [orders]);
  const deliveredRevenue = useMemo(
    () =>
      orders
        .filter((order) => order.status === "delivered")
        .reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
    [orders]
  );

  const handleAccept = async (orderId) => {
    setActionLoading(`accept-${orderId}`);
    try {
      await acceptOrder(orderId);
      await loadDashboard();
      showToast("Order accepted successfully.", "success");
    } catch (error) {
      showToast(error?.response?.data?.message || "Failed to accept order.", "error");
    } finally {
      setActionLoading("");
    }
  };

  const handleReject = async (orderId) => {
    if (!rejectReason.trim()) {
      setRejectFieldError("Please enter a reason for rejection.");
      return;
    }
    setRejectFieldError("");
    setActionLoading(`reject-${orderId}`);
    try {
      await rejectOrder(orderId, rejectReason.trim());
      setRejectOpen("");
      setRejectReason("");
      await loadDashboard();
      showToast("Order rejected.", "success");
    } catch (error) {
      showToast(error?.response?.data?.message || "Failed to reject order.", "error");
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Welcome back, {user?.name || "Farmer"}</h1>
        <p className="text-sm text-gray-500">{formatDateTime(new Date())}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {dashboardLoading ? (
          <div className="md:col-span-3 min-h-40 flex items-center justify-center border border-gray-100 rounded-xl bg-white">
            <LoadingSpinner message="Loading stats..." />
          </div>
        ) : dashboardError ? (
          <div className="md:col-span-3 card border-red-100 bg-red-50 text-red-800 text-sm">{dashboardError}</div>
        ) : (
          <>
            <div className="stat-card border-l-4 border-green-500">
              <p className="text-sm text-gray-500">Total Crops Listed</p>
              <p className="text-2xl font-bold text-gray-800">{crops.length}</p>
            </div>
            <div className="stat-card border-l-4 border-amber-500">
              <p className="text-sm text-gray-500">Pending Orders</p>
              <p className="text-2xl font-bold text-gray-800">{pendingOrders.length}</p>
            </div>
            <div className="stat-card border-l-4 border-blue-500">
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-800">{formatPrice(deliveredRevenue)}</p>
            </div>
          </>
        )}
      </div>

      <section className="card mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Today&apos;s Market Rates</h2>
        <p className="text-sm text-gray-500 mt-1">Live mandi prices to help you set fair crop prices</p>
        {mandiLoading ? (
          <LoadingSpinner message="Loading mandi prices..." />
        ) : mandiError ? (
          <p className="text-sm text-red-600 mt-4">{mandiError}</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
            {mandi.map((item) => (
              <div key={item.cropType} className="rounded-lg border border-gray-200 p-3 bg-gray-50">
                <p className="text-sm text-gray-500 capitalize">{item.cropType}</p>
                <p className="text-xl font-bold text-gray-800">{formatPrice(item.pricePerKg)}</p>
                <p className="text-xs text-gray-400">INR/kg</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Incoming Orders</h2>
          <span className="badge bg-green-100 text-green-700">{pendingOrders.length}</span>
        </div>

        {dashboardLoading ? (
          <LoadingSpinner message="Loading orders..." />
        ) : dashboardError ? (
          <p className="text-sm text-gray-600">{dashboardError}</p>
        ) : pendingOrders.length === 0 ? (
          <EmptyState title="No pending orders" message="New orders will appear here" />
        ) : (
          <div className="space-y-4">
            {pendingOrders.map((order) => (
              <div key={order._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-800">
                    {order.retailerId?.name} - {order.retailerId?.location?.district}, {order.retailerId?.location?.state}
                  </p>
                  <p className="text-xs text-gray-500">{formatDateTime(order.createdAt)}</p>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  {order.cropId?.name} - {order.quantity} units - {formatPrice(order.totalPrice)}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={actionLoading === `accept-${order._id}`}
                    onClick={() => handleAccept(order._id)}
                  >
                    {actionLoading === `accept-${order._id}` ? "Accepting..." : "Accept"}
                  </button>
                  <button type="button" className="btn-danger" onClick={() => setRejectOpen(order._id)}>
                    Reject
                  </button>
                </div>

                {rejectOpen === order._id && (
                  <div className="mt-3 space-y-2">
                    <input
                      className="input-field"
                      placeholder="Reason for rejection"
                      value={rejectReason}
                      onChange={(e) => {
                        setRejectReason(e.target.value);
                        setRejectFieldError("");
                      }}
                    />
                    {rejectFieldError ? <p className="text-sm text-red-600">{rejectFieldError}</p> : null}
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={actionLoading === `reject-${order._id}`}
                      onClick={() => handleReject(order._id)}
                    >
                      {actionLoading === `reject-${order._id}` ? "Submitting..." : "Confirm"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
