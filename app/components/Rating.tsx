"use client";
import { useState, useSyncExternalStore } from "react";
export function Rating({
  id,
  revision,
  rating,
  count,
}: {
  id: string;
  revision: number;
  rating: number;
  count: number;
}) {
  const [value, setValue] = useState({ rating, vote_count: count, score: 0 });
  const storageKey = `jokezap-vote-${id}-${revision}`;
  const savedScore = useSyncExternalStore(
    (notify) => {
      window.addEventListener("jokezap-vote", notify);
      return () => window.removeEventListener("jokezap-vote", notify);
    },
    () => {
      try {
        return Number(localStorage.getItem(storageKey) ?? 0);
      } catch {
        return 0;
      }
    },
    () => 0,
  );
  const selected = value.score || savedScore;
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function vote(score: number) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, revision, score }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Vote not saved.");
      setValue(data);
      try {
        localStorage.setItem(storageKey, String(data.score));
        window.dispatchEvent(new Event("jokezap-vote"));
      } catch {}
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vote not saved.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={`rating-control${value.score ? " reaction-saved" : ""}`}>
      <fieldset disabled={busy}>
        <legend>How funny was it?</legend>
        {[
          { score: 5, emoji: "😂", label: "Funny" },
          { score: 3, emoji: "🙂", label: "Good" },
          { score: 1, emoji: "😐", label: "Not for me" },
        ].map(({ score, emoji, label }) => (
          <button
            key={score}
            type="button"
            aria-pressed={
              selected > 0 &&
              (score === 5
                ? selected >= 4
                : score === 3
                  ? selected === 3
                  : selected <= 2)
            }
            onClick={() => void vote(score)}
            aria-label={`${label} — ${score} out of 5`}
          >
            <span aria-hidden="true">{emoji}</span> {label}
          </button>
        ))}
      </fieldset>
      <span role="status">
        {value.vote_count
          ? `${Number(value.rating).toFixed(1)} / 5 · ${value.vote_count} ${value.vote_count === 1 ? "vote" : "votes"}`
          : "Not rated yet"}
        {value.score ? " · Your vote is saved" : ""}
      </span>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
