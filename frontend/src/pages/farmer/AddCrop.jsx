import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../../components/Toast";
import LoadingSpinner from "../../components/LoadingSpinner";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { createCrop, getMandiPrice } from "../../api/crops";
import { formatPrice } from "../../utils/formatDate";

const cropTypes = ["vegetable", "fruit", "grain", "spice", "other"];
const units = ["kg", "quintal", "tonne"];

function validateAddCrop(form, todayISO) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Crop name is required.";
  if (!form.type) errors.type = "Crop type is required.";
  const qty = Number(form.quantity);
  if (!form.quantity && form.quantity !== 0) errors.quantity = "Quantity is required.";
  else if (!Number.isFinite(qty) || qty <= 0) errors.quantity = "Quantity must be greater than 0.";
  if (!form.unit) errors.unit = "Unit is required.";
  const price = Number(form.pricePerUnit);
  if (!form.pricePerUnit && form.pricePerUnit !== 0) errors.pricePerUnit = "Price per unit is required.";
  else if (!Number.isFinite(price) || price <= 0) errors.pricePerUnit = "Price must be greater than 0.";
  if (!form.harvestDate) errors.harvestDate = "Harvest date is required.";
  else if (new Date(form.harvestDate) > new Date(`${todayISO}T23:59:59`)) {
    errors.harvestDate = "Harvest date cannot be in the future.";
  }
  return errors;
}

export default function AddCrop() {
  usePageTitle("Add Crop");
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [mandiLoading, setMandiLoading] = useState(true);
  const [mandiError, setMandiError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [mandi, setMandi] = useState([]);
  const [form, setForm] = useState({
    name: "",
    type: "vegetable",
    quantity: "",
    unit: "kg",
    pricePerUnit: "",
    harvestDate: "",
    description: "",
    image: null,
  });

  const today = new Date().toISOString().split("T")[0];

  const loadMandi = useCallback(async () => {
    setMandiLoading(true);
    setMandiError("");
    try {
      const results = await Promise.all(cropTypes.map((type) => getMandiPrice(type)));
      setMandi(results.map((x) => x.data));
    } catch {
      setMandiError("Could not load mandi prices. You can still list your crop.");
      setMandi([]);
    } finally {
      setMandiLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMandi();
  }, [loadMandi]);

  const estimatedValue = useMemo(() => Number(form.quantity || 0) * Number(form.pricePerUnit || 0), [form.quantity, form.pricePerUnit]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateAddCrop(form, today);
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    try {
      if (form.image) {
        const body = new FormData();
        body.append("name", form.name.trim());
        body.append("type", form.type);
        body.append("quantity", form.quantity);
        body.append("unit", form.unit);
        body.append("pricePerUnit", form.pricePerUnit);
        body.append("harvestDate", form.harvestDate);
        body.append("description", form.description);
        body.append("image", form.image);
        await createCrop(body);
      } else {
        await createCrop({
          name: form.name.trim(),
          type: form.type,
          quantity: Number(form.quantity),
          unit: form.unit,
          pricePerUnit: Number(form.pricePerUnit),
          harvestDate: form.harvestDate,
          description: form.description,
        });
      }

      showToast("Crop listed successfully!", "success");
      setForm({
        name: "",
        type: "vegetable",
        quantity: "",
        unit: "kg",
        pricePerUnit: "",
        harvestDate: "",
        description: "",
        image: null,
      });
      setTimeout(() => navigate("/farmer/my-crops"), 600);
    } catch (apiError) {
      showToast(apiError?.response?.data?.message || "Failed to list crop.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <div className="lg:col-span-2 card">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">List a New Crop</h1>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <input
              className="input-field"
              placeholder="Crop Name"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            {fieldErrors.name ? <p className="text-sm text-red-600 mt-1">{fieldErrors.name}</p> : null}
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-2">Type</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {cropTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setField("type", type)}
                  className={`rounded-lg border px-3 py-2 text-sm capitalize ${
                    form.type === type ? "border-green-600 bg-green-50 text-green-700" : "border-gray-300"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            {fieldErrors.type ? <p className="text-sm text-red-600 mt-1">{fieldErrors.type}</p> : null}
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <input
                className="input-field"
                type="number"
                min={1}
                step="any"
                placeholder="Quantity"
                value={form.quantity}
                onChange={(e) => setField("quantity", e.target.value)}
              />
              {fieldErrors.quantity ? <p className="text-sm text-red-600 mt-1">{fieldErrors.quantity}</p> : null}
            </div>
            <div>
              <select className="input-field" value={form.unit} onChange={(e) => setField("unit", e.target.value)}>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
              {fieldErrors.unit ? <p className="text-sm text-red-600 mt-1">{fieldErrors.unit}</p> : null}
            </div>
          </div>

          <div>
            <input
              className="input-field"
              type="number"
              min={0}
              step="any"
              placeholder="Price per Unit (Rs.)"
              value={form.pricePerUnit}
              onChange={(e) => setField("pricePerUnit", e.target.value)}
            />
            {fieldErrors.pricePerUnit ? <p className="text-sm text-red-600 mt-1">{fieldErrors.pricePerUnit}</p> : null}
          </div>

          <p className="text-sm text-gray-600">
            Estimated value: {formatPrice(estimatedValue)} for {form.quantity || 0} {form.unit}
          </p>

          <div>
            <input
              className="input-field"
              type="date"
              max={today}
              value={form.harvestDate}
              onChange={(e) => setField("harvestDate", e.target.value)}
            />
            {fieldErrors.harvestDate ? <p className="text-sm text-red-600 mt-1">{fieldErrors.harvestDate}</p> : null}
          </div>

          <textarea
            className="input-field"
            rows={3}
            placeholder="Description (optional)"
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
          />
          <input className="input-field" type="file" accept="image/*" onChange={(e) => setField("image", e.target.files?.[0] || null)} />

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Listing..." : "List Crop"}
          </button>
        </form>
      </div>

      <div className="card h-fit">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Today&apos;s Market Rates</h2>
        {mandiLoading ? <LoadingSpinner message="Loading mandi prices..." /> : null}
        {!mandiLoading && mandiError ? <p className="text-sm text-amber-700 mb-3">{mandiError}</p> : null}
        {!mandiLoading && !mandiError ? (
          <div className="space-y-2">
            {mandi.map((item) => (
              <div
                key={item.cropType}
                className={`rounded-lg border p-3 flex items-center justify-between ${
                  item.cropType === form.type ? "border-green-600 bg-green-50" : "border-gray-200"
                }`}
              >
                <p className="capitalize text-sm text-gray-700">{item.cropType}</p>
                <p className="font-semibold">{formatPrice(item.pricePerKg)}/kg</p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-4 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
          Set your price based on market rates to attract more buyers and ensure fair value for your produce.
        </div>
      </div>
    </div>
  );
}
