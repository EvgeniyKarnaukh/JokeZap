import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";

function secret() {
  const value = process.env.JOKEZAP_APP_SECRET;
  if (!value || value.length < 32)
    throw new Error("Application security is not configured.");
  return value;
}
export function digest(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}
export function signToken(payload: Record<string, unknown>, seconds: number) {
  const data = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + seconds,
    }),
  ).toString("base64url");
  return `${data}.${digest(data)}`;
}
export function verifyToken(
  token: string,
  purpose: string,
): Record<string, unknown> | null {
  try {
    const [data, mac, extra] = token.split(".");
    if (!data || !mac || extra) return null;
    const a = Buffer.from(mac);
    const b = Buffer.from(digest(data));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (
      payload.purpose !== purpose ||
      !Number.isFinite(payload.exp) ||
      payload.exp < Date.now() / 1000
    )
      return null;
    return payload;
  } catch {
    return null;
  }
}
export function uuid(value: unknown): string {
  const text = String(value ?? "");
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text))
    throw new Error("Invalid identifier.");
  return text;
}
export { randomUUID };
