import { BuilderShell } from "@/components/layout/builder-shell";
import { ClientRedirect } from "@/components/layout/client-redirect";
import { ENABLE_SV } from "@/lib/feature-flags";

export default function ScarletVioletPage() {
  return ENABLE_SV ? <BuilderShell gameMode="sv" /> : <ClientRedirect to="/champions" />;
}
