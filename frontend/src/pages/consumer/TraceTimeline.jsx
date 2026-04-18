import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { getTrace } from "../../api/trace";
import { toAssetUrl } from "../../api/index";
import LoadingSpinner from "../../components/LoadingSpinner";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate, formatDateTime } from "../../utils/formatDate";

function LeafIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21c-4.5 0-8-3.6-8-8 0-6 8-13 8-13s8 7 8 13c0 4.4-3.5 8-8 8z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21V11M9 14h6" />
    </svg>
  );
}

function TruckIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zm2-11V9a2 2 0 00-2-2h-2m-9 15H5a2 2 0 01-2-2v-9h12v13m0 0v-5a2 2 0 012-2h6l4 4v9a2 2 0 01-2 2h-8" />
    </svg>
  );
}

function ShopIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function GearIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function RoleTimelineIcon({ role }) {
  const r = String(role || "").toLowerCase();
  const wrap = "w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white ";
  if (r === "farmer") return <div className={`${wrap} bg-green-600`}><LeafIcon className="w-5 h-5" /></div>;
  if (r === "transporter") return <div className={`${wrap} bg-blue-600`}><TruckIcon className="w-5 h-5" /></div>;
  if (r === "retailer") return <div className={`${wrap} bg-amber-500`}><ShopIcon className="w-5 h-5" /></div>;
  return <div className={`${wrap} bg-gray-500`}><GearIcon className="w-5 h-5" /></div>;
}

function roleBadgeClass(role) {
  const r = String(role || "").toLowerCase();
  if (r === "farmer") return "bg-green-100 text-green-800";
  if (r === "transporter") return "bg-blue-100 text-blue-800";
  if (r === "retailer") return "bg-amber-100 text-amber-800";
  return "bg-gray-100 text-gray-700";
}

export default function TraceTimeline() {
  usePageTitle("Product Journey");
  const { qrId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await getTrace(qrId);
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(true);
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [qrId]);

  const events = useMemo(() => {
    const list = data?.traceLog?.events || [];
    return [...list].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [data]);

  const crop = data?.crop;
  const farmer = data?.farmer;
  const retailer = data?.retailer;
  const freshnessScore = Number(data?.freshnessScore ?? 0);
  const fulfilled = data?.farmerOrdersFulfilled ?? 0;

  const freshnessLabel =
    freshnessScore >= 70 ? "Very Fresh" : freshnessScore >= 40 ? "Moderately Fresh" : "Low Freshness";
  const freshnessRing =
    freshnessScore >= 70 ? "bg-green-500 ring-green-200" : freshnessScore >= 40 ? "bg-amber-500 ring-amber-200" : "bg-red-500 ring-red-200";

  const ratingNum = farmer?.ratingScore != null ? Number(farmer.ratingScore).toFixed(1) : "—";
  const starFill =
    farmer?.ratingScore != null ? Math.min(5, Math.max(0, Math.round(Number(farmer.ratingScore)))) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <LoadingSpinner message="Loading product journey..." />
      </div>
    );
  }

  if (error || !data?.shipment) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
          <svg className="w-9 h-9 text-red-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid QR Code</h1>
        <p className="text-gray-600 max-w-md">This QR code is not valid or has expired.</p>
      </div>
    );
  }

  const harvestDistrict = farmer?.location?.district || "";
  const harvestState = farmer?.location?.state || "";

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Hero */}
        <section className="rounded-2xl bg-green-50 border border-green-200 overflow-hidden mb-6 shadow-sm">
          <div className="w-full max-h-48 bg-green-100 overflow-hidden">
            {crop?.imageUrl ? (
              <img src={toAssetUrl(crop.imageUrl)} alt={crop?.name} className="w-full max-h-48 object-cover" />
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-green-700 gap-2">
                <LeafIcon className="w-14 h-14 opacity-80" />
                <span className="text-sm font-medium">Fresh produce</span>
              </div>
            )}
          </div>
          <div className="p-5">
            <h1 className="text-2xl font-bold text-green-800">{crop?.name}</h1>
            <span className="badge bg-green-100 text-green-900 capitalize mt-2 inline-block">{crop?.type}</span>
            <div className="flex items-start gap-2 mt-4 text-green-900">
              <svg className="w-5 h-5 shrink-0 mt-0.5 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-sm leading-snug">
                Harvested in <span className="font-semibold">{harvestDistrict}</span>,{" "}
                <span className="font-semibold">{harvestState}</span>
              </p>
            </div>
            <p className="text-sm text-green-800 mt-2">
              Harvested on <span className="font-medium">{formatDate(crop?.harvestDate)}</span>
            </p>
            <div className="flex flex-col items-center mt-6">
              <div
                className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-inner ring-4 ${freshnessRing}`}
              >
                {Math.round(freshnessScore)}
              </div>
              <p className="text-sm font-semibold text-gray-800 mt-3">{freshnessLabel}</p>
            </div>
          </div>
        </section>

        {/* Farmer */}
        <section className="rounded-xl bg-white border border-gray-100 shadow-sm border-l-4 border-green-500 p-5 mb-6">
          <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2">Grown by</p>
          <h2 className="text-xl font-bold text-gray-900">{farmer?.name}</h2>
          <p className="text-gray-600 mt-1">
            {farmer?.location?.district}, {farmer?.location?.state}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={n <= starFill ? "text-amber-400 text-xl leading-none" : "text-gray-200 text-xl leading-none"}>
                  ★
                </span>
              ))}
            </div>
            <span className="text-sm font-semibold text-gray-800">{ratingNum} out of 5</span>
          </div>
          <p className="text-sm text-gray-600 mt-2">{fulfilled} orders fulfilled</p>
          <span className="badge bg-green-100 text-green-800 mt-3 inline-block">Verified Farmer</span>
        </section>

        {/* Timeline */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-green-700 text-center mb-1">Product Journey</h2>
          <p className="text-center text-gray-500 text-sm mb-6">From field to your hands</p>

          <div className="relative">
            <div className="absolute left-5 top-3 bottom-3 w-0.5 bg-green-100" aria-hidden />
            {events.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-6">No journey events recorded yet.</p>
            ) : null}
            <ul className="space-y-8">
              {events.map((ev, idx) => (
                <li key={`${idx}-${ev.timestamp}`} className="relative flex gap-4">
                  <div className="relative z-10 shrink-0">
                    <RoleTimelineIcon role={ev.role} />
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-bold text-gray-900">{ev.actor}</span>
                      <span className={`badge capitalize ${roleBadgeClass(ev.role)}`}>{ev.role || "system"}</span>
                    </div>
                    <p className="text-gray-700 leading-snug">{ev.action}</p>
                    {ev.note ? <p className="text-sm italic text-gray-500 mt-2 pl-1 border-l-2 border-gray-200">{ev.note}</p> : null}
                    <p className="text-xs text-gray-400 mt-2">{formatDateTime(ev.timestamp)}</p>
                    {ev.photoUrl ? (
                      <div className="mt-3">
                        <img
                          src={toAssetUrl(ev.photoUrl)}
                          alt=""
                          className="w-full max-h-40 object-cover rounded-xl border border-gray-100"
                        />
                        <p className="text-xs text-gray-400 mt-1">Condition photo</p>
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Retailer */}
        <section className="rounded-xl bg-white border border-gray-100 shadow-sm p-5 mb-8">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Available at</p>
          <h3 className="text-lg font-bold text-gray-900">{retailer?.name}</h3>
          <p className="text-gray-600 mt-1">
            {retailer?.location?.district}, {retailer?.location?.state}
          </p>
        </section>

        {/* Footer */}
        <footer className="rounded-xl bg-gray-50 border border-gray-100 p-6 text-center">
          <p className="text-lg font-bold text-green-700">AgriChain</p>
          <p className="text-sm text-gray-700 mt-3 font-medium">This product journey is recorded and verified by AgriChain</p>
          <p className="text-xs text-gray-500 mt-2 leading-relaxed">Transparent farm-to-consumer supply chain platform</p>
          <p className="text-xs text-gray-400 mt-5">Scan date: {formatDate(new Date())}</p>
        </footer>
      </div>
    </div>
  );
}
