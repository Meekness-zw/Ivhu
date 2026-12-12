import "server-only";
import { createHmac } from "node:crypto";

/**
 * A short-lived pass that tells the Auvryx assistant who is signed in to the admin,
 * so it doesn't ask them to sign in again. Signed with the drop secret, valid for an hour.
 * Returns null when AUVRYX_DROP_SECRET or AUVRYX_ADMIN_EMAIL isn't set (the assistant then
 * asks the admin to sign in itself).
 */
export function auvryxPass(): string | null {
  const secret = process.env.AUVRYX_DROP_SECRET;
  const email = process.env.AUVRYX_ADMIN_EMAIL?.trim();
  if (!secret || !email) return null;
  const body = Buffer.from(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}
