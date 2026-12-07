import { ResetForm } from "./ResetForm";
export const metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Reset({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const p = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Reset your password</h1>
      <p>Request a new email, then return here to choose your password.</p>
      <ResetForm sent={p.sent === "1"} error={Boolean(p.error)} />
    </main>
  );
}
