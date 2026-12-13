"use client";
import { useSyncExternalStore } from "react";
const event = "jokezap-theme";
function subscribe(notify: () => void) {
  window.addEventListener(event, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(event, notify);
    window.removeEventListener("storage", notify);
  };
}
function snapshot() {
  try {
    return localStorage.getItem("jokezap-theme") ?? "system";
  } catch {
    return "system";
  }
}
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, snapshot, () => "system");
  function change() {
    const next =
      theme === "system" ? "dark" : theme === "dark" ? "light" : "system";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("jokezap-theme", next);
    } catch {}
    window.dispatchEvent(new Event(event));
  }
  return (
    <button
      className="theme-toggle"
      onClick={change}
      aria-label={`Colour theme: ${theme}. Change theme`}
    >
      {theme === "dark" ? "☾" : theme === "light" ? "☀" : "◐"}
    </button>
  );
}
