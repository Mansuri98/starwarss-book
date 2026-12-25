"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function SignIn({ supabase, open, onClose }: { supabase: SupabaseClient; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setState(error ? "idle" : "sent");
    if (error) setError(error.status === 429 ? "Too many emails sent. Wait a minute and try again." : "The email could not be sent. Check the address and try again.");
  };

  return (
    <dialog ref={dialog} className="dialog slab" onClose={onClose} aria-labelledby="signin-title">
      <button type="button" className="icon-btn dialog-x" onClick={onClose} aria-label="Close"><X /></button>
      {state === "sent" ? (
        <>
          <h2 id="signin-title">Check your email</h2>
          <p>We sent a sign in link to {email}. Open it in this same browser.</p>
          <button type="button" className="btn" onClick={() => setState("idle")}>Use another address</button>
        </>
      ) : (
        <form onSubmit={send}>
          <h2 id="signin-title">Sign in to generate</h2>
          <p>Your videos and prompts are saved to your account. No password needed.</p>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-hot" disabled={state === "sending"}>
            {state === "sending" ? "Sending" : "Email me a link"}
          </button>
        </form>
      )}
    </dialog>
  );
}
