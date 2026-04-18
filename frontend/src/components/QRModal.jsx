import { useEffect, useState } from "react";

import { toAssetUrl } from "../api/index";

export default function QRModal({ qrCodeUrl, qrId, isOpen, onClose, consumerTraceUrl }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!isOpen) return null;

  const resolvedQrSrc = toAssetUrl(qrCodeUrl);
  const traceUrl =
    consumerTraceUrl ||
    (typeof window !== "undefined" ? `${window.location.origin}/trace/${qrId}` : `/trace/${qrId}`);

  const copyLink = async () => {
    await navigator.clipboard.writeText(traceUrl);
    setCopied(true);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="absolute top-3 right-3 text-gray-500" onClick={onClose}>
          x
        </button>
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Batch QR Code</h3>

        <div className="w-56 h-56 mx-auto bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
          <img src={resolvedQrSrc} alt="Batch QR code" className="w-full h-full object-contain" />
        </div>

        <p className="text-sm text-gray-500 text-center mt-3">Scan to view product journey</p>
        <p className="text-xs text-gray-600 mt-2 break-all text-center">{traceUrl}</p>

        <div className="mt-5 flex gap-2 justify-center">
          <button type="button" className="btn-secondary" onClick={copyLink}>
            {copied ? "Copied!" : "Copy Link"}
          </button>
          <button type="button" className="btn-primary" onClick={() => window.open(resolvedQrSrc, "_blank")}>
            Download QR
          </button>
          <button type="button" className="btn-danger" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

