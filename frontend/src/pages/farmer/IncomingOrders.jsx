import { useCallback, useEffect, useMemo, useState } from "react";
import Toast from "../../components/Toast";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { acceptOrder, getMyOrders, rejectOrder } from "../../api/orders";
import { formatDateTime, formatPrice } from "../../utils/formatDate";

const tabs = ["all", "pending", "accepted", "rejected", "delivered"];

export default function IncomingOrders() {
  usePageTitle("Farmer Orders");
  const { toast, showToast, hideToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("all");
  const [rejectOrderId, setRejectOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await getMyOrders();
      setOrders(response.data || []);
    } catch {
      setLoadError("Could not load orders. Please refresh and try again.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filtered = useMemo(
    () => (tab === "all" ? orders : orders.filter((order) => order.status === tab)),
    [orders, tab]
  );

  const handleAccept = async (orderId) => {
    setActionLoading(`accept-${orderId}`);
    try {
      await acceptOrder(orderId);
      await loadOrders();
      showToast("Order accepted.", "success");
    } catch (err) {
      showToast(err?.response?.data?.message || "Could not accept order.", "error");
    } finally {
      setActionLoading("");
    }
  };

  const handleReject = async (orderId) => {
    if (!reason.trim()) {
      setReasonError("Please enter a rejection reason.");
      return;
    }
    setReasonError("");
    setActionLoading(`reject-${orderId}`);
    try {
      await rejectOrder(orderId, reason.trim());
      setRejectOrderId("");
      setReason("");
      await loadOrders();
      showToast("Order rejected.", "success");
    } catch (err) {
      showToast(err?.response?.data?.message || "Could not reject order.", "error");
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Incoming Orders</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`px-3 py-1.5 rounded-full text-sm capitalize ${tab === item ? "bg-green-600 text-white" : "bg-white border border-gray-300"}`}
          >
            {item.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading orders..." />
      ) : loadError ? (
        <div className="card border-red-100 bg-red-50 text-red-800 text-sm">{loadError}</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No orders in this tab" message="Orders will appear here when available." />
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <div key={order._id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <p className="font-semibold text-gray-800">{order.retailerId?.name}</p>
                <div className="flex items-center gap-2">
                  <StatusBadge status={order.status} />
                  <p className="text-xs text-gray-500">{formatDateTime(order.createdAt)}</p>
                </div>
              </div>

              <p className="text-sm text-gray-700">
                {order.cropId?.name} ({order.cropId?.type})
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {order.quantity} units · {formatPrice(order.totalPrice)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {order.retailerId?.location?.district}, {order.retailerId?.location?.state}
              </p>

              {order.status === "pending" ? (
                <div className="mt-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={actionLoading === `accept-${order._id}`}
                      onClick={() => handleAccept(order._id)}
                    >
                      {actionLoading === `accept-${order._id}` ? "Accepting..." : "Accept"}
                    </button>
                    <button type="button" className="btn-danger" onClick={() => setRejectOrderId(order._id)}>
                      Reject
                    </button>
                  </div>

                  {rejectOrderId === order._id && (
                    <div className="mt-3 space-y-2">
                      <input
                        className="input-field"
                        placeholder="Reason for rejection"
                        value={reason}
                        onChange={(e) => {
                          setReason(e.target.value);
                          setReasonError("");
                        }}
                      />
                      {reasonError ? <p className="text-sm text-red-600">{reasonError}</p> : null}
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
              ) : (
                <div className="mt-3 text-sm text-gray-600">
                  <p className="capitalize">Order status: {order.status.replace("_", " ")}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
