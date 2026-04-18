import { useCallback, useEffect, useState } from "react";

/**
 * Centralized toast state. Auto-hides after 3 seconds.
 * @returns {{ toast: { message: string, type: string } | null, showToast: Function, hideToast: Function }}
 */
export function useToast() {
  const [toast, setToast] = useState(null);

  const hideToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => hideToast(), 3000);
    return () => clearTimeout(t);
  }, [toast, hideToast]);

  return { toast, showToast, hideToast };
}
