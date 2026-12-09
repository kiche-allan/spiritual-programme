"use client";
// Shared sign-in prompt: Google (and email link when enabled), with a consent tick first.
import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { EMAIL_LINK_ENABLED, callbackUrl, getAuthClient } from "@/lib/auth/client";

const serif = "'Cormorant Garamond',Georgia,serif";
const field: CSSProperties = {
  width: "100%", minHeight: 48, boxSizing: "border-box", borderRadius: 10,
  border: "1.5px solid var(--border)", background: "var(--bg2)", color: "var(--t1)",
  padding: "0 14px", fontFamily: "Lato,sans-serif", fontSize: 16,
};
const btn: CSSProperties = {
  minHeight: 50, borderRadius: 999, border: "1.5px solid var(--border)", background: "var(--bg2)", color: "var(--t1)",
  fontFamily: "Lato,sans-serif", fontSize: 15, fontWeight: 700, padding: "0 24px", cursor: "pointer", width: "100%",
};

export function SignInGate({ nextPath, heading, intro, consent: consentText }: {
  nextPath: string; heading: string; intro: string; consent: string;
}) {
  const [consent, setConsent] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const google = async () => {
    setError(null);
    if (!consent) { setError("Please tick the box to agree before continuing."); return; }
    const c = getAuthClient();
    if (!c) { setError("Sign-in is not available right now."); return; }
    setBusy(true);
    const { error: e } = await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(nextPath) } });
    if (e) { setError("Could not start Google sign-in. Please try again."); setBusy(false); }
  };

  const sendLink = async () => {
    setError(null);
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) { setError("Enter a valid email address."); emailRef.current?.focus(); return; }
    if (!consent) { setError("Please tick the box to agree before continuing."); return; }
    const c = getAuthClient();
    if (!c) { setError("Sign-in is not available right now."); return; }
    setBusy(true);
    const { error: e } = await c.auth.signInWithOtp({ email: value, options: { emailRedirectTo: callbackUrl(nextPath), shouldCreateUser: true } });
    setBusy(false);
    if (e) { setError("We could not send the link just now. Please wait a minute and try again."); return; }
    setSent(true);
  };

  if (sent) {
    return (
      <section>
        <h1 style={{ fontFamily: serif, fontSize: 34, fontWeight: 600, margin: "12px 0" }}>Check your email</h1>
        <p role="status" style={{ color: "var(--tm)", lineHeight: 1.6 }}>
          We sent a sign-in link to <strong style={{ color: "var(--t1)" }}>{email}</strong>. Open it on this device. If you can't see it, check your spam folder.
        </p>
      </section>
    );
  }

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 16, fontFamily: "Lato,sans-serif" }}>
      <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 600, lineHeight: 1.1, margin: "12px 0 0" }}>{heading}</h1>
      <p style={{ color: "var(--tm)", lineHeight: 1.6, margin: 0 }}>{intro}</p>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.5, color: "var(--t1)" }}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ width: 22, height: 22, marginTop: 1, flexShrink: 0 }} />
        <span>I agree to the <Link href="/privacy" style={{ color: "var(--t1)" }}>privacy notice</Link>{consentText}</span>
      </label>
      <button type="button" onClick={google} disabled={busy} style={{ ...btn, opacity: busy ? 0.6 : 1 }}>Continue with Google</button>
      {EMAIL_LINK_ENABLED && (
        <>
          <label htmlFor="sg-email" style={{ fontSize: 13, fontWeight: 700 }}>Or use your email address</label>
          <input id="sg-email" ref={emailRef} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
            value={email} onChange={e => setEmail(e.target.value)} style={field} />
          <button type="button" onClick={sendLink} disabled={busy} style={{ ...btn, background: "#121F3D", color: "#fff", border: "none", opacity: busy ? 0.6 : 1 }}>Email me a sign-in link</button>
        </>
      )}
      {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
    </section>
  );
}
