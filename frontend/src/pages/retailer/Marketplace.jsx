import { useCallback, useEffect, useMemo, useState } from "react";
import Toast from "../../components/Toast";
import CropCard from "../../components/CropCard";
import EmptyState from "../../components/EmptyState";
import LoadingSpinner from "../../components/LoadingSpinner";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getCrops } from "../../api/crops";
import { placeOrder } from "../../api/orders";
import { formatPrice } from "../../utils/formatDate";

const CROP_TYPES = ["All", "Vegetable", "Fruit", "Grain", "Spice", "Other"];

const FRESHNESS_PRESETS = [
  { id: "any", label: "Any", min: null },
  { id: "fresh", label: "Fresh 70+", min: 70 },
  { id: "good", label: "Good 40+", min: 40 },
  { id: "all", label: "All", min: null },
];

export default function Marketplace() {
  usePageTitle("Crop Marketplace");
  const { toast, showToast, hideToast } = useToast();
  const [allCrops, setAllCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [freshnessId, setFreshnessId] = useState("any");
  const [modalCrop, setModalCrop] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [qtyFieldError, setQtyFieldError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getCrops();
      setAllCrops(res.data || []);
    } catch {
      setLoadError("Could not load crops. Please check your connection and try again.");
      setAllCrops([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!modalCrop) return;
    setQuantity(1);
    setModalError("");
    setQtyFieldError("");
  }, [modalCrop]);

  const filteredCrops = useMemo(() => {
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);
    const freshPreset = FRESHNESS_PRESETS.find((f) => f.id === freshnessId);
    const minFresh = freshPreset?.min;

    return allCrops.filter((crop) => {
      if (typeFilter !== "All" && String(crop.type).toLowerCase() !== typeFilter.toLowerCase()) return false;
      if (min !== null && Number.isFinite(min) && crop.pricePerUnit < min) return false;
      if (max !== null && Number.isFinite(max) && crop.pricePerUnit > max) return false;
      if (minFresh != null && (crop.freshnessScore || 0) < minFresh) return false;
      return true;
    });
  }, [allCrops, typeFilter, minPrice, maxPrice, freshnessId]);

  const openOrderModal = (crop) => {
    setModalCrop(crop);
    setModalError("");
  };

  const closeModal = () => {
    if (submitting) return;
    setModalCrop(null);
  };

  const maxQty = modalCrop ? Math.max(1, Number(modalCrop.quantity) || 1) : 1;
  const parsedQty = Number(quantity);
  const safeQty =
    Number.isFinite(parsedQty) && parsedQty > 0 ? Math.min(Math.floor(parsedQty), maxQty) : 1;
  const unitPrice = modalCrop ? Number(modalCrop.pricePerUnit) || 0 : 0;
  const lineTotal = safeQty * unitPrice;

  const validateQty = () => {
    const q = Number(quantity);
    if (quantity === "" || quantity === null || Number.isNaN(q)) {
      setQtyFieldError("Quantity is required.");
      return false;
    }
    if (!Number.isFinite(q) || q <= 0) {
      setQtyFieldError("Quantity must be greater than 0.");
      return false;
    }
    if (q > maxQty) {
      setQtyFieldError(`Quantity cannot exceed ${maxQty} ${modalCrop?.unit || ""}.`);
      return false;
    }
    setQtyFieldError("");
    return true;
  };

  const handleConfirmOrder = async () => {
    if (!modalCrop) return;
    if (!validateQty()) return;

    setSubmitting(true);
    setModalError("");
    try {
      await placeOrder({ cropId: modalCrop._id, quantity: safeQty });
      setAllCrops((prev) => prev.filter((c) => c._id !== modalCrop._id));
      showToast("Order placed successfully!", "success");
      setModalCrop(null);
    } catch (err) {
      setModalError(err?.response?.data?.message || "Could not place order.");
    } finally {
      setSubmitting(false);
    }
  };

  const clearFilters = () => {
    setTypeFilter("All");
    setMinPrice("");
    setMaxPrice("");
    setFreshnessId("any");
  };

  const emptyNoData = !loading && !loadError && allCrops.length === 0;
  const emptyFiltered = !loading && !loadError && allCrops.length > 0 && filteredCrops.length === 0;

  return (
    <div>
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
        <h1 className="text-2xl font-bold text-gray-800">Crop Marketplace</h1>
        <p className="text-sm text-gray-500 sm:text-right">{allCrops.length} crops available</p>
      </div>

      <div className="sticky top-16 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mb-6 bg-gray-50/95 backdrop-blur border-b border-gray-200 space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide w-full sm:w-auto">Type</span>
          {CROP_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                typeFilter === t ? "bg-amber-200 text-amber-900" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Min ₹</label>
            <input
              className="input-field w-28 py-2"
              type="number"
              min={0}
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Max ₹</label>
            <input
              className="input-field w-28 py-2"
              type="number"
              min={0}
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide w-full sm:w-auto">Freshness</span>
          {FRESHNESS_PRESETS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFreshnessId(f.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                freshnessId === f.id ? "bg-amber-200 text-amber-900" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {f.label}
            </button>
          ))}
          <button type="button" className="btn-secondary text-sm ml-auto" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="card border-red-100 bg-red-50 text-red-800 text-sm mb-6">{loadError}</div>
      ) : null}

      {loading ? (
        <LoadingSpinner message="Loading crops..." />
      ) : emptyNoData ? (
        <EmptyState title="No crops available" message="There are no crops listed right now. Please check back later." />
      ) : emptyFiltered ? (
        <EmptyState title="No crops match your filters" message="Try adjusting type, price, or freshness filters." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCrops.map((crop) => (
            <CropCard key={crop._id} crop={crop} onOrder={openOrderModal} />
          ))}
        </div>
      )}

      {modalCrop && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="presentation"
          onClick={closeModal}
        >
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="absolute top-3 right-3 text-gray-500 hover:text-gray-700" onClick={closeModal}>
              ×
            </button>
            <h3 className="text-xl font-semibold text-gray-800 mb-1">Place order</h3>
            <p className="text-gray-600 font-medium">{modalCrop.name}</p>
            <p className="text-sm text-gray-500 mt-1">
              Farmer: {modalCrop.farmerId?.name || "—"} · {formatPrice(modalCrop.pricePerUnit)} / {modalCrop.unit}
            </p>
            <p className="text-sm text-gray-500">Available: {modalCrop.quantity} {modalCrop.unit}</p>

            <label className="block text-sm font-medium text-gray-700 mt-4 mb-1">Quantity</label>
            <input
              className="input-field"
              type="number"
              min={1}
              max={maxQty}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value);
                setQtyFieldError("");
              }}
            />
            {qtyFieldError ? <p className="text-sm text-red-600 mt-1">{qtyFieldError}</p> : null}

            <p className="mt-4 text-lg font-semibold text-amber-800">Total: {formatPrice(lineTotal)}</p>

            {modalError ? <p className="mt-2 text-sm text-red-600">{modalError}</p> : null}

            <div className="mt-6 flex gap-2 justify-end flex-wrap">
              <button type="button" className="btn-secondary" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={handleConfirmOrder} disabled={submitting}>
                {submitting ? "Placing…" : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
