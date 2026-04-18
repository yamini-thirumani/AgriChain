import { useEffect, useState } from "react";

const bg = {
  success: "bg-green-600",
  error: "bg-red-600",
  warning: "bg-amber-600",
};

/**
 * Fixed bottom-right toast with slide-in from the right.
 * Auto-dismiss timing is handled by useToast (caller).
 */
export default function Toast({ message, type = "success", onClose }) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const safeType = bg[type] ? type : "success";

  return (
    <div
      className={`fixed bottom-4 right-4 z-[100] max-w-sm shadow-lg rounded-lg text-white px-4 py-3 text-sm flex items-start gap-3 transition-transform duration-300 ease-out ${
        bg[safeType]
      } ${entered ? "translate-x-0 opacity-100" : "translate-x-full opacity-90"}`}
      role="alert"
    >
      <span className="flex-1">{message}</span>
      <button type="button" className="shrink-0 opacity-90 hover:opacity-100 font-bold leading-none" onClick={onClose} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
