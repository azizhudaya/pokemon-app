"use client";

import { useEffect } from "react";
import { migrateV1TeamToV2 } from "@/lib/migration/v1-to-v2";

export function MigrationGate() {
  useEffect(() => {
    migrateV1TeamToV2();
  }, []);
  return null;
}
