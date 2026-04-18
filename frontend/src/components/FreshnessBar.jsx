export default function FreshnessBar({ score, showLabel = true }) {
  const safeScore = Math.max(0, Math.min(100, Number(score || 0)));
  const colorClass = safeScore >= 70 ? "bg-green-500" : safeScore >= 40 ? "bg-amber-500" : "bg-red-500";
  const label = safeScore >= 70 ? "Very Fresh" : safeScore >= 40 ? "Moderately Fresh" : "Low Freshness";

  return (
    <div className="w-full flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{label}</span>
        {showLabel && <span>{safeScore}%</span>}
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full ${colorClass} rounded-full transition-all duration-500`} style={{ width: `${safeScore}%` }} />
      </div>
    </div>
  );
}

