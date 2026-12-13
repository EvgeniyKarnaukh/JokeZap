"use client";
import { useState } from "react";
export function JokeText({
  setup,
  punchline,
}: {
  setup: string;
  punchline: string;
}) {
  const [hidden, setHidden] = useState(false),
    [revealed, setRevealed] = useState(false);
  return (
    <div className="joke-text">
      <p className="reading-setup">{setup}</p>
      {punchline && (
        <>
          <label className="reveal-option">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => {
                setHidden(e.target.checked);
                setRevealed(false);
              }}
            />{" "}
            Reveal punchline on tap
          </label>
          {hidden && !revealed ? (
            <button className="reveal-button" onClick={() => setRevealed(true)}>
              Show punchline
            </button>
          ) : (
            <p className="reading-punchline punchline-reveal">{punchline}</p>
          )}
        </>
      )}
    </div>
  );
}
