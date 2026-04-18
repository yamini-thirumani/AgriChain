import { toAssetUrl } from "../api/index";
import { formatDate, formatPrice } from "../utils/formatDate";
import FreshnessBar from "./FreshnessBar";

export default function CropCard({ crop, onOrder }) {
  const harvestDate = new Date(crop?.harvestDate);
  const ageInDays = Math.floor((Date.now() - harvestDate.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="card relative hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      {ageInDays > 5 && <span className="badge bg-red-100 text-red-700 absolute top-3 right-3">Urgent</span>}

      <div className="w-full h-40 rounded-lg overflow-hidden mb-4 bg-green-100 flex items-center justify-center">
        {crop?.imageUrl ? (
          <img src={toAssetUrl(crop.imageUrl)} alt={crop.name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-green-700 text-sm font-medium">No Image</span>
        )}
      </div>

      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-lg font-semibold text-gray-800">{crop?.name}</h3>
        <span className="badge bg-green-100 text-green-700 capitalize">{crop?.type}</span>
      </div>

      <p className="text-sm text-gray-600 mb-1">
        {crop?.farmerId?.name || "Unknown Farmer"} - {crop?.farmerId?.location?.district || ""},{" "}
        {crop?.farmerId?.location?.state || ""}
      </p>
      <p className="text-sm text-gray-500 mb-3">Harvested: {crop?.harvestDate ? formatDate(crop.harvestDate) : "N/A"}</p>

      <div className="mb-3">
        <FreshnessBar score={crop?.freshnessScore || 0} />
      </div>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-2xl font-bold text-green-700">{formatPrice(crop?.pricePerUnit)}</p>
          <p className="text-xs text-gray-500">per {crop?.unit}</p>
        </div>
        {onOrder && (
          <button type="button" className="btn-primary" onClick={() => onOrder(crop)}>
            Order Now
          </button>
        )}
      </div>
    </div>
  );
}

