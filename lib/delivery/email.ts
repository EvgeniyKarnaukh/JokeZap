export type EmailPayload = {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
};
export function emailReady() {
  return Boolean(
    process.env.RESEND_API_KEY &&
    process.env.RESEND_FROM &&
    process.env.NEXT_PUBLIC_SITE_URL,
  );
}
export function escapeHtml(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
export async function sendEmail(payload: EmailPayload, key: string) {
  if (!emailReady()) throw new Error("Email sending is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    console.warn("JokeZap email provider rejected delivery", {
      status: response.status,
    });
    throw new Error("Email delivery failed.");
  }
  const data = (await response.json()) as { id: string };
  if (!data.id) throw new Error("Invalid provider response.");
  return data.id;
}
