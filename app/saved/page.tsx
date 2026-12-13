import { SavedJokes } from "../components/SavedJokes";
export const metadata = {
  title: "Your saved jokes",
  robots: { index: false, follow: true },
};
export default function SavedPage() {
  return (
    <main className="page-width feed-page">
      <h1>Your favourites.</h1>
      <p className="feed-description">
        Saved on this device. No account needed.
      </p>
      <SavedJokes />
    </main>
  );
}
