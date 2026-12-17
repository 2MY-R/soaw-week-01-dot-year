"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

function friendlyAuthError(message: string): string {
  if (/rate limit/i.test(message)) {
    return "Too many sign-in emails just now. Wait about an hour, or we need custom email (Resend) for a higher limit.";
  }
  return message;
}

export function SignIn({ authError }: { authError?: boolean }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    authError ? "That sign-in expired. Request a new code." : null,
  );
  const [busy, setBusy] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: signError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
    });
    setBusy(false);
    if (signError) {
      setError(friendlyAuthError(signError.message));
      return;
    }
    setSent(true);
    setCode("");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    if (verifyError) {
      setError(friendlyAuthError(verifyError.message));
      return;
    }
    // onAuthStateChange in DotYear picks up the session
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <p className="font-heading text-3xl font-semibold tracking-tight text-stone-900">
          Dot Year
        </p>
        <p className="text-sm text-stone-500">
          Sign in with email to keep your year of moods.
        </p>
      </header>

      {sent ? (
        <form onSubmit={verifyCode} className="flex flex-col gap-3">
          <p className="text-sm text-stone-600">
            Enter the code sent to <strong>{email.trim()}</strong>.
          </p>
          <label className="flex flex-col gap-1 text-sm text-stone-600">
            Code
            <input
              type="text"
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-center font-mono text-xl tracking-widest text-stone-900 outline-none focus:border-stone-500"
              autoFocus
            />
          </label>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Checking…" : "Sign in"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            disabled={busy}
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
            }}
          >
            Use a different email
          </Button>
        </form>
      ) : (
        <form onSubmit={sendCode} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-stone-600">
            Email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 outline-none focus:border-stone-500"
            />
          </label>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Sending…" : "Email me a code"}
          </Button>
        </form>
      )}
    </div>
  );
}
