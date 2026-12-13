import { readAdminCookie, sessionValid } from "@/lib/admin-session";
import { AdminGate } from "@/components/admin-gate";

/** Session cookie must be read at request time. */
export const instant = false;

export default async function AtelierVaultPage() {
  const ok = await sessionValid(await readAdminCookie());
  return <AdminGate initialAuthed={ok} />;
}
