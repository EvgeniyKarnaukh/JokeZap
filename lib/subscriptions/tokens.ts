import { signToken, verifyToken, uuid } from "../security/tokens";
export function subscriptionToken(
  id: string,
  version: number,
  purpose: "confirm" | "unsubscribe" | "manage",
) {
  return signToken(
    { purpose: `subscription-${purpose}`, id, version },
    purpose === "confirm" ? 172800 : 86400 * 365,
  );
}
export function parseSubscriptionToken(
  token: string,
  purpose: "confirm" | "unsubscribe" | "manage",
) {
  const p = verifyToken(token, `subscription-${purpose}`);
  if (!p || !Number.isInteger(p.version)) return null;
  try {
    return { id: uuid(p.id), version: p.version as number };
  } catch {
    return null;
  }
}
