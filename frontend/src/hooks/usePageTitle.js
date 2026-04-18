import { useEffect } from "react";

/** Sets document.title to "AgriChain — [pageTitle]" while mounted */
export function usePageTitle(pageTitle) {
  useEffect(() => {
    const prev = document.title;
    document.title = pageTitle ? `AgriChain — ${pageTitle}` : "AgriChain";
    return () => {
      document.title = prev;
    };
  }, [pageTitle]);
}
