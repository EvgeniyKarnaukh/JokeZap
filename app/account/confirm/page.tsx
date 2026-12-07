import { Confirm } from "./Confirm";
export const metadata = {
  title: "Confirm your account",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return (
    <main className="page-width admin-page">
      <h1>Confirm your account</h1>
      <Confirm />
    </main>
  );
}
