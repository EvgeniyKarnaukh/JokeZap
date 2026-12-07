"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestReset, finishReset } from "./actions";
export function ResetForm({ sent, error }: { sent: boolean; error: boolean }) {
  const [recovery, setRecovery] = useState<{
      token: string;
      error: boolean;
    } | null>(null),
    [state, action, pending] = useActionState(finishReset, { error: "" });
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const hash = new URLSearchParams(location.hash.slice(1));
    const token =
      hash.get("type") === "recovery" ? (hash.get("access_token") ?? "") : "";
    history.replaceState(null, "", location.pathname + location.search);
    // The state synchronizes an external authentication callback once after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecovery({ token, error: hash.has("error") });
  }, []);
  if (!recovery) return <p>Checking your recovery session…</p>;
  if (recovery.token)
    return (
      <form action={action} className="admin-fields admin-panel">
        <input type="hidden" name="token" value={recovery.token} />
        <label>
          New password
          <input
            type="password"
            name="password"
            required
            minLength={12}
            maxLength={256}
            autoComplete="new-password"
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            name="confirmation"
            required
            minLength={12}
            maxLength={256}
            autoComplete="new-password"
          />
        </label>
        {state.error && <p role="alert">{state.error}</p>}
        <button disabled={pending} className="button button-dark">
          {pending ? "Saving…" : "Save new password"}
        </button>
      </form>
    );
  return (
    <>
      {(error || recovery.error) && (
        <p role="alert">
          The request or link could not be used. Wait a few minutes, then
          request a new email and use the newest link once.
        </p>
      )}
      {sent && (
        <p role="status">
          If the account exists, a reset email has been requested.
        </p>
      )}
      <form action={requestReset} className="admin-fields admin-panel">
        <label>
          Email
          <input name="email" type="email" required maxLength={254} />
        </label>
        <button className="button button-dark">Request reset email</button>
      </form>
    </>
  );
}
