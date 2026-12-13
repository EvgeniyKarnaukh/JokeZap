export const bookmarkKey = "jokezap-saved";
export const bookmarkEvent = "jokezap-bookmarks";
export function savedSlugs(): string[] {
  try {
    const values: unknown = JSON.parse(
      localStorage.getItem(bookmarkKey) ?? "[]",
    );
    return Array.isArray(values)
      ? values
          .filter(
            (s): s is string =>
              typeof s === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s),
          )
          .slice(0, 100)
      : [];
  } catch {
    return [];
  }
}
export function bookmarkSnapshot() {
  return JSON.stringify(savedSlugs());
}
export function subscribeBookmarks(notify: () => void) {
  window.addEventListener(bookmarkEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(bookmarkEvent, notify);
    window.removeEventListener("storage", notify);
  };
}
export function toggleBookmark(slug: string) {
  const saved = savedSlugs();
  const exists = saved.includes(slug);
  if (!exists && saved.length >= 100)
    throw new Error(
      "You can keep up to 100 jokes on this device. Remove one to save another.",
    );
  localStorage.setItem(
    bookmarkKey,
    JSON.stringify(exists ? saved.filter((s) => s !== slug) : [...saved, slug]),
  );
  window.dispatchEvent(new Event(bookmarkEvent));
}
