import type { FeedJoke } from "../feed/model";
export function categoryTitle(name: string) {
  return /\bjokes?$/i.test(name.trim()) ? name.trim() : `${name.trim()} jokes`;
}
export function jokeTitle(
  joke: Pick<FeedJoke, "slug" | "category" | "category_label">,
) {
  const titles: Record<string, string> = {
    "haunted-house-friday-deadline": "The ghost and the deadline",
    "breakup-amazon-parcel": "Breaking up, picking up",
    "brutus-culture-fit": "Et tu, Brute?",
    "ai-takeover-dinner-decision": "AI takes over dinner",
    "facebook-moderator-heaven-appeal": "Heaven's community standards",
    "cheesecake-community-standards": "The cheesecake ban",
    "identity-check-moved-on": "Still verifying my identity",
    "meta-support-suspicious-silence": "Suspiciously quiet",
    "marketplace-sofa-heartbreak": "A better offer for the sofa",
  };
  const words = joke.slug.replaceAll("-", " ");
  const title =
    titles[joke.slug] ?? words.charAt(0).toUpperCase() + words.slice(1);
  return title.length > 58 ? title.slice(0, 55).trimEnd() + "…" : title;
}
export function clip(text: string, length = 155) {
  return text.length > length
    ? text.slice(0, length - 1).trimEnd() + "…"
    : text;
}
