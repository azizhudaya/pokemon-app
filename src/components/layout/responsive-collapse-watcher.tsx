"use client";

import { useEffect } from "react";
import { useUiStore } from "@/store/ui-store";

const LG_BREAKPOINT = 1024;

export function ResponsiveCollapseWatcher() {
  const applyResponsiveCollapse = useUiStore((s) => s.applyResponsiveCollapse);

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${LG_BREAKPOINT}px)`);

    let debounceId: ReturnType<typeof setTimeout>;
    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      clearTimeout(debounceId);
      debounceId = setTimeout(() => {
        applyResponsiveCollapse(!e.matches);
      }, 150);
    };

    handleChange(mql);
    mql.addEventListener("change", handleChange as (e: MediaQueryListEvent) => void);
    return () => {
      mql.removeEventListener("change", handleChange as (e: MediaQueryListEvent) => void);
      clearTimeout(debounceId);
    };
  }, [applyResponsiveCollapse]);

  return null;
}
