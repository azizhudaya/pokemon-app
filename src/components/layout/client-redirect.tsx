"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Redirect for the static export, where server redirects don't exist. Keeps the
 * URL fragment, so a share link survives the hop.
 */
export function ClientRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(`${to}${window.location.hash}`);
  }, [router, to]);
  return null;
}
