const statusClasses = {
  available: "bg-green-100 text-green-800",
  ordered: "bg-amber-100 text-amber-800",
  in_transit: "bg-blue-100 text-blue-800",
  delivered: "bg-gray-200 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  accepted: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  assigned: "bg-blue-100 text-blue-800",
  picked_up: "bg-indigo-100 text-indigo-800",
};

export default function StatusBadge({ status }) {
  const normalizedStatus = String(status || "").toLowerCase();
  const classes = statusClasses[normalizedStatus] || "bg-gray-100 text-gray-700";

  return <span className={`badge ${classes}`}>{normalizedStatus.replace(/_/g, " ")}</span>;
}

