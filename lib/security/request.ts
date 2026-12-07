import { cookies, headers } from "next/headers";
import { digest, randomUUID, signToken, verifyToken } from "./tokens";
import { queueRequest } from "../queue/store";
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return (
    origin === new URL(request.url).origin ||
    Boolean(origin && origin === process.env.NEXT_PUBLIC_SITE_URL)
  );
}
export async function visitorKey(purpose = "vote") {
  const jar = await cookies();
  const existing = verifyToken(
    jar.get("jokezap_visitor")?.value ?? "",
    "visitor",
  );
  let id = existing?.id;
  if (typeof id !== "string") {
    id = randomUUID();
    jar.set(
      "jokezap_visitor",
      signToken({ purpose: "visitor", id }, 86400 * 365),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 86400 * 365,
      },
    );
  }
  return digest(`${purpose}:${id}`);
}
export async function rateLimit(action: string, limit: number, seconds = 60) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const key = digest(
    `rate:${action}:${new Date().toISOString().slice(0, 10)}:${ip}`,
  );
  return queueRequest<boolean>("rpc/joke_check_rate", "POST", {
    p_key: key,
    p_limit: limit,
    p_seconds: seconds,
  });
}
