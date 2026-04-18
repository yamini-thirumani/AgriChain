import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../../components/Toast";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import QRModal from "../../components/QRModal";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getMyOrders, rateFarmer, raiseDispute } from "../../api/orders";
import { getShipment } from "../../api/shipments";
import { formatDateTime, formatPrice } from "../../utils/formatDate";

const TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "in_transit", label: "In Transit" },
  { id: "delivered", label: "Delivered" },
  { id: "rejected", label: "Rejected" },
];

function StarPicker({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-700 shrink-0">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`text-2xl leading-none p-0.5 rounded transition-colors ${
              n <= value ? "text-amber-500" : "text-gray-200 hover:text-amber-200"
            }`}
            aria-label={`${label} ${n} stars`}
          >
            ★
          </button>
        ))}
      </div>
    </div>
  );
}

function RatingSummary({ ratings }) {
  const q = ratings.qualityRating;
  const a = ratings.accuracyRating;
  const p = ratings.packagingRating;
  const avg = ((q + a + p) / 3).toFixed(1);
  return (
    <div className="text-sm text-gray-700">
      <p className="font-medium text-amber-800">Your rating: {avg} / 5</p>
      <p className="text-xs text-gray-500 mt-1">
        Quality {q} · Accuracy {a} · Packaging {p}
      </p>
    </div>
  );
}

export default function MyOrders() {
  usePageTitle("My Orders");
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("all");
  const [ratingOrder, setRatingOrder] = useState(null);
  const [qR, setQR] = useState({ q: 3, a: 3, p: 3 });
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [disputeOrder, setDisputeOrder] = useState(null);
  const [disputeNote, setDisputeNote] = useState("");
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [qrModal, setQrModal] = useState({ open: false, qrCodeUrl: "", qrId: "", loading: false });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getMyOrders();
      setOrders(res.data || []);
    } catch {
      setLoadError("Could not load orders. Please try again.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!ratingOrder) return;
    setQR({ q: 3, a: 3, p: 3 });
  }, [ratingOrder]);

  useEffect(() => {
    if (!disputeOrder) return;
    setDisputeNote("");
  }, [disputeOrder]);

  const filtered = useMemo(() => {
    if (tab === "all") return orders;
    return orders.filter((o) => o.status === tab);
  }, [orders, tab]);

  const openQr = async (order) => {
    const sid = order.shipment?._id;
    if (!sid) return;
    setQrModal({ open: true, qrCodeUrl: "", qrId: "", loading: true });
    try {
      const res = await getShipment(sid);
      const s = res.data;
      setQrModal({
        open: true,
        qrCodeUrl: s.qrCodeUrl || "",
        qrId: s.qrId || "",
        loading: false,
      });
    } catch {
      setQrModal({ open: false, qrCodeUrl: "", qrId: "", loading: false });
      showToast("Could not load QR data.", "error");
    }
  };

  const submitRating = async () => {
    if (!ratingOrder) return;
    setRatingSubmitting(true);
    try {
      const res = await rateFarmer(ratingOrder._id, {
        qualityRating: qR.q,
        accuracyRating: qR.a,
        packagingRating: qR.p,
      });
      const updated = res.data?.order;
      setOrders((prev) =>
        prev.map((o) => {
          if (o._id !== ratingOrder._id) return o;
          const ratings = updated?.retailerRatings || {
            qualityRating: qR.q,
            accuracyRating: qR.a,
            packagingRating: qR.p,
            submittedAt: new Date().toISOString(),
          };
          return { ...o, retailerRatings: ratings };
        })
      );
      setRatingOrder(null);
      showToast("Rating submitted.", "success");
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to submit rating.", "error");
    } finally {
      setRatingSubmitting(false);
    }
  };

  const submitDispute = async () => {
    if (!disputeOrder || !disputeNote.trim()) return;
    setDisputeSubmitting(true);
    try {
      await raiseDispute(disputeOrder._id, disputeNote.trim());
      setOrders((prev) =>
        prev.map((o) =>
          o._id === disputeOrder._id
            ? {
                ...o,
                qualityDispute: { raised: true, note: disputeNote.trim(), raisedAt: new Date().toISOString() },
              }
            : o
        )
      );
      setDisputeOrder(null);
      showToast("Dispute raised", "warning");
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to submit dispute.", "error");
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const tabLabel = TABS.find((t) => t.id === tab)?.label || "Orders";

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <h1 className="text-2xl font-bold text-gray-800 mb-6">My Orders</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.id ? "bg-amber-100 text-amber-800" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading orders..." />
      ) : loadError ? (
        <div className="card border-red-100 bg-red-50 text-red-800 text-sm">{loadError}</div>
      ) : filtered.length === 0 ? (
        <EmptyState title={tab === "all" ? "No orders yet" : `No ${tabLabel} orders`} message="Orders you place will show up here." />
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <div key={order._id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{order.cropId?.name || "Crop"}</h2>
                  <span className="badge bg-amber-100 text-amber-800 capitalize mt-1 inline-block">{order.cropId?.type || "—"}</span>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <div className="text-gray-600">
                  <p className="font-medium text-gray-800">{order.farmerId?.name || "Farmer"}</p>
                  <p className="text-gray-500">
                    {order.farmerId?.location?.district}, {order.farmerId?.location?.state}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-700">
                    Qty: <span className="font-semibold">{order.quantity}</span>
                  </p>
                  <p className="font-semibold text-gray-900">{formatPrice(order.totalPrice)}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-500">{formatDateTime(order.createdAt)}</p>
                <div className="flex flex-wrap gap-2 justify-end">
                  {order.status === "pending" && <span className="text-sm text-gray-500">Awaiting farmer response</span>}
                  {order.status === "accepted" && <span className="text-sm text-gray-500">Awaiting transporter</span>}
                  {order.status === "in_transit" && order.shipment?._id && (
                    <button
                      type="button"
                      className="btn-primary text-sm py-1.5 px-3"
                      onClick={() => navigate(`/retailer/track/${order.shipment._id}`)}
                    >
                      Track Shipment
                    </button>
                  )}
                  {order.status === "delivered" && (
                    <>
                      {order.retailerRatings?.submittedAt ? (
                        <RatingSummary ratings={order.retailerRatings} />
                      ) : (
                        <button type="button" className="btn-secondary text-sm py-1.5 px-3" onClick={() => setRatingOrder(order)}>
                          Rate Farmer
                        </button>
                      )}
                      <button type="button" className="btn-secondary text-sm py-1.5 px-3" onClick={() => openQr(order)}>
                        View QR
                      </button>
                      <button type="button" className="btn-danger text-xs py-1.5 px-2" onClick={() => setDisputeOrder(order)}>
                        Raise Dispute
                      </button>
                    </>
                  )}
                  {order.status === "rejected" && (
                    <div className="w-full rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm p-3">
                      <p className="font-medium">Rejection reason</p>
                      <p className="mt-1">{order.rejectionReason || "No reason provided."}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {ratingOrder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="presentation"
          onClick={() => !ratingSubmitting && setRatingOrder(null)}
        >
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="absolute top-3 right-3 text-gray-500"
              disabled={ratingSubmitting}
              onClick={() => setRatingOrder(null)}
            >
              ×
            </button>
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Rate {ratingOrder.farmerId?.name || "Farmer"}</h3>
            <StarPicker label="Quality (was the crop as described?)" value={qR.q} onChange={(n) => setQR((s) => ({ ...s, q: n }))} />
            <StarPicker label="Accuracy (was quantity correct?)" value={qR.a} onChange={(n) => setQR((s) => ({ ...s, a: n }))} />
            <StarPicker label="Packaging (was it well packaged?)" value={qR.p} onChange={(n) => setQR((s) => ({ ...s, p: n }))} />
            <button type="button" className="btn-primary w-full mt-6" disabled={ratingSubmitting} onClick={submitRating}>
              {ratingSubmitting ? "Submitting…" : "Submit Rating"}
            </button>
          </div>
        </div>
      )}

      {disputeOrder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="presentation"
          onClick={() => !disputeSubmitting && setDisputeOrder(null)}
        >
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="absolute top-3 right-3 text-gray-500"
              disabled={disputeSubmitting}
              onClick={() => setDisputeOrder(null)}
            >
              ×
            </button>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">Raise Quality Dispute</h3>
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg p-2 mb-4">
              This will be logged and visible in the shipment trace
            </p>
            <textarea
              className="input-field min-h-[120px]"
              required
              placeholder="Describe the issue…"
              value={disputeNote}
              onChange={(e) => setDisputeNote(e.target.value)}
            />
            <button
              type="button"
              className="btn-danger w-full mt-4"
              disabled={disputeSubmitting || !disputeNote.trim()}
              onClick={submitDispute}
            >
              {disputeSubmitting ? "Submitting…" : "Submit Dispute"}
            </button>
          </div>
        </div>
      )}

      <QRModal
        isOpen={qrModal.open && !qrModal.loading && Boolean(qrModal.qrId)}
        qrCodeUrl={qrModal.qrCodeUrl}
        qrId={qrModal.qrId}
        onClose={() => setQrModal({ open: false, qrCodeUrl: "", qrId: "", loading: false })}
      />

      {qrModal.open && qrModal.loading && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg">
            <LoadingSpinner message="Loading QR…" />
          </div>
        </div>
      )}
    </div>
  );
}
