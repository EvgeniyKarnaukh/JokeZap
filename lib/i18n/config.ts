// Publish a locale only after its own editorial content and routes are ready.
export const locales = [
  { code: "en", name: "English", htmlLang: "en", ogLocale: "en_US" },
] as const;
export const defaultLanguage = locales[0];
// Keep current English URLs stable. Additional locales can use /es/, /de/, etc.
export function languageAlternates(path: string) {
  return { en: path, "x-default": path };
}
