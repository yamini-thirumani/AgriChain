import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMyCrops } from "../../api/crops";
import EmptyState from "../../components/EmptyState";
import FreshnessBar from "../../components/FreshnessBar";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate, formatPrice } from "../../utils/formatDate";

const filters = [
  { key: "all", label: "All" },
  { key: "available", label: "Available" },
  { key: "ordered", label: "Ordered" },
  { key: "in_transit", label: "In Transit" },
  { key: "delivered", label: "Delivered" },
];

export default function MyCrops() {
  usePageTitle("My Crops");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [crops, setCrops] = useState([]);
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState("");
  const [draftPrice, setDraftPrice] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getMyCrops()
      .then((response) => {
        if (!cancelled) setCrops(response.data || []);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load your crops. Please try again.");
          setCrops([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? crops : crops.filter((crop) => crop.status === filter)),
    [crops, filter]
  );

  const saveLocalPrice = (cropId) => {
    setCrops((prev) =>
      prev.map((crop) => (crop._id === cropId ? { ...crop, pricePerUnit: Number(draftPrice || crop.pricePerUnit) } : crop))
    );
    setEditingId("");
    setDraftPrice("");
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold text-gray-800">My Crops</h1>
        <Link to="/farmer/add-crop" className="btn-primary text-center">
          Add New Crop
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`px-3 py-1.5 rounded-full text-sm ${filter === item.key ? "bg-green-600 text-white" : "bg-white border border-gray-300 text-gray-700"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading crops..." />
      ) : error ? (
        <div className="card border-red-100 bg-red-50 text-red-800 text-sm">{error}</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="You haven't listed any crops yet"
          message="Start by adding your first crop listing."
          actionLabel="Add Your First Crop"
          onAction={() => navigate("/farmer/add-crop")}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-200">
                <th className="py-2">Crop Name</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Harvest Date</th>
                <th>Freshness</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((crop) => (
                <tr key={crop._id} className="border-b border-gray-100 align-top">
                  <td className="py-3">
                    <p className="font-semibold text-gray-800">{crop.name}</p>
                    <p className="text-gray-500 truncate max-w-[220px]">{crop.description || "No description"}</p>
                  </td>
                  <td>
                    <span className="badge bg-green-100 text-green-700 capitalize">{crop.type}</span>
                  </td>
                  <td>
                    {crop.quantity} {crop.unit}
                  </td>
                  <td>{formatPrice(crop.pricePerUnit)}</td>
                  <td>{crop.harvestDate ? formatDate(crop.harvestDate) : "—"}</td>
                  <td className="w-40">
                    <FreshnessBar score={crop.freshnessScore} showLabel={false} />
                  </td>
                  <td>
                    <StatusBadge status={crop.status} />
                  </td>
                  <td>
                    {crop.status === "available" && (
                      <div className="flex items-center gap-2">
                        {editingId === crop._id ? (
                          <>
                            <input
                              className="input-field w-24"
                              type="number"
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(e.target.value)}
                            />
                            <button type="button" className="btn-secondary" onClick={() => saveLocalPrice(crop._id)}>
                              Save
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingId(crop._id);
                              setDraftPrice(String(crop.pricePerUnit));
                            }}
                          >
                            Edit Price
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
