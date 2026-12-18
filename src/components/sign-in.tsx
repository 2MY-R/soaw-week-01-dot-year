"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { devLoginEnabled } from "@/lib/dev-store";
import { createClient } from "@/lib/supabase/client";

const RESEND_SECONDS = 60;
const EXAMPLE_HUES = [145, 145, 200, 45, 145, 0, 200, 280, 45, 145, 200, 200, 30];

function friendlyAuthError(message: string): string {
  if (/rate limit|too many|security purposes/i.test(message)) {
    return "Too many code requests just now. Wait a few minutes and try again.";
  }
  if (/expired|invalid|token/i.test(message)) {
    return "That code didn't work. Check it, or send a new one.";
  }
  return "Something went wrong. Try again in a moment.";
}

function ExampleGrid() {
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }} aria-hidden>
      {Array.from({ length: 60 }, (_, i) => {
        const filled = i < 47;
        const hue = EXAMPLE_HUES[(i * 7) % EXAMPLE_HUES.length];
        return (
          <span
            key={i}
            className="aspect-square rounded-full border"
            style={{
              backgroundColor: filled ? `hsl(${hue} 70% 52%)` : "var(--dot-empty)",
              borderColor: filled ? "transparent" : "var(--dot-border)",
            }}
          />
        );
      })}
    </div>
  );
}

export function SignIn({
  authError,
  onDevSignIn,
}: {
  authError?: boolean;
  onDevSignIn: () => void;
}) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    authError ? "That sign-in expired. Request a new code." : null,
  );
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function requestCode(): Promise<boolean> {
    setBusy(true);
    setError(null);
    const { error: signError } = await createClient().auth.signInWithOtp({
      email: email.trim(),
    });
    setBusy(false);
    if (signError) {
      setError(friendlyAuthError(signError.message));
      return false;
    }
    setResendIn(RESEND_SECONDS);
    return true;
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (await requestCode()) {
      setSent(true);
      setCode("");
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: verifyError } = await createClient().auth.verifyOtp({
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
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-6">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="font-heading text-3xl font-semibold tracking-tight">Dot Year</p>
          <p className="text-sm text-muted-foreground">
            Your year in 365 dots. Tap a day, colour how it felt, and save the whole year as an
            image.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <ExampleGrid />

      {devLoginEnabled && (
        <Button type="button" size="lg" variant="secondary" className="w-full" onClick={onDevSignIn}>
          Sign in (localhost, no email)
        </Button>
      )}

      {sent ? (
        <form onSubmit={verifyCode} className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Enter the code sent to <strong className="text-foreground">{email.trim()}</strong>.
          </p>
          <label className="flex flex-col gap-1 text-sm text-muted-foreground">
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
              className="rounded-lg border border-input bg-background px-3 py-2 text-center font-mono text-xl tracking-widest text-foreground outline-none focus:border-ring"
              autoFocus
            />
          </label>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Checking…" : "Sign in"}
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              disabled={busy || resendIn > 0}
              onClick={requestCode}
            >
              {resendIn > 0 ? `Resend code (${resendIn}s)` : "Resend code"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              disabled={busy}
              onClick={() => {
                setSent(false);
                setCode("");
                setError(null);
              }}
            >
              Different email
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={sendCode} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-muted-foreground">
            Email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus:border-ring"
            />
          </label>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Sending…" : "Email me a code"}
          </Button>
        </form>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Private: only you see your year. No password, just a code by email.
      </p>
    </div>
  );
}
