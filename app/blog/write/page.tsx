// app/blog/write/page.tsx — sign in, then submit a post for review.
"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { EMAIL_LINK_ENABLED, callbackUrl, getAuthClient, useAuthState } from "@/lib/auth/client";
import { KINDS, LIMITS, wordCount, type Kind } from "@/lib/community-posts";

const NEXT_PATH = "/blog/write";
const serif = "'Cormorant Garamond',Georgia,serif";
const field: CSSProperties = {
  width: "100%", minHeight: 48, boxSizing: "border-box", borderRadius: 10,
  border: "1.5px solid var(--border)", background: "var(--bg2)", color: "var(--t1)",
  padding: "0 14px", fontFamily: "Lato,sans-serif", fontSize: 16,
};
const label: CSSProperties = { fontFamily: "Lato,sans-serif", fontSize: 13, fontWeight: 700, color: "var(--t1)" };
const primary: CSSProperties = {
  minHeight: 50, borderRadius: 999, border: "none", background: "#121F3D", color: "#fff",
  fontFamily: "Lato,sans-serif", fontSize: 15, fontWeight: 700, padding: "0 24px", cursor: "pointer", width: "100%",
};
const secondary: CSSProperties = { ...primary, background: "transparent", color: "var(--t1)", border: "1.5px solid var(--t1)" };

type Mine = { slug: string; title: string; status: "pending" | "published" | "rejected"; reject_reason: string | null };

export default function WritePage() {
  const auth = useAuthState();
  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "104px 20px 80px", fontFamily: "Lato,sans-serif" }}>
        <Link href="/blog" style={{ ...label, color: "var(--tm)", textDecoration: "none", display: "inline-flex", minHeight: 44, alignItems: "center" }}>← Blog</Link>
        {auth.status === "loading" ? (
          <p role="status" style={{ color: "var(--tm)" }}>Loading…</p>
        ) : auth.status === "signedOut" ? (
          <SignInGate />
        ) : (
          <Composer email={auth.email} />
        )}
      </main>
    </>
  );
}

function SignInGate() {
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
    const { error: e } = await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(NEXT_PATH) } });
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
    const { error: e } = await c.auth.signInWithOtp({ email: value, options: { emailRedirectTo: callbackUrl(NEXT_PATH), shouldCreateUser: true } });
    setBusy(false);
    if (e) { setError("We could not send the link just now. Please wait a minute and try again."); return; }
    setSent(true);
  };

  if (sent) {
    return (
      <section>
        <h1 style={{ fontFamily: serif, fontSize: 34, fontWeight: 600, margin: "12px 0" }}>Check your email</h1>
        <p role="status" style={{ color: "var(--tm)", lineHeight: 1.6 }}>
          We sent a sign-in link to <strong style={{ color: "var(--t1)" }}>{email}</strong>. Open it on this device to start writing. If you can't see it, check your spam folder.
        </p>
      </section>
    );
  }

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 600, lineHeight: 1.1, margin: "12px 0 0" }}>Sign in to share your reflection</h1>
      <p style={{ color: "var(--tm)", lineHeight: 1.6, margin: 0 }}>
        So readers know who is speaking, and so we can keep this a safe place to talk about faith. Reading never needs an account.
      </p>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.5, color: "var(--t1)" }}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ width: 22, height: 22, marginTop: 1, flexShrink: 0 }} />
        <span>I agree to the <Link href="/privacy" style={{ color: "var(--t1)" }}>privacy notice</Link>, and that the name I choose will show on my post.</span>
      </label>
      <button type="button" onClick={google} disabled={busy} style={{ ...primary, background: "var(--bg2)", color: "var(--t1)", border: "1.5px solid var(--border)", opacity: busy ? 0.6 : 1 }}>
        Continue with Google
      </button>
      {EMAIL_LINK_ENABLED && (
        <>
          <label htmlFor="w-email" style={label}>Or use your email address</label>
          <input id="w-email" ref={emailRef} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
            value={email} onChange={e => setEmail(e.target.value)} style={field} />
          <button type="button" onClick={sendLink} disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>Email me a sign-in link</button>
        </>
      )}
      {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
      <p style={{ fontSize: 12, color: "var(--tl)", lineHeight: 1.5, margin: 0 }}>Your email is never shown on a post.</p>
    </section>
  );
}

function Composer({ email }: { email: string }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Kind>("reflection");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [town, setTown] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [mine, setMine] = useState<Mine[]>([]);

  const loadMine = () =>
    fetch("/api/community-posts/mine").then(r => (r.ok ? r.json() : { posts: [] })).then(d => setMine(d.posts ?? [])).catch(() => {});

  useEffect(() => {
    loadMine();
    getAuthClient()?.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata as { full_name?: string; name?: string } | undefined;
      const first = (meta?.full_name ?? meta?.name ?? "").split(" ")[0];
      setName(n => n || first || "");
    });
  }, []);

  const words = useMemo(() => wordCount(body), [body]);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await fetch("/api/community-posts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, body, authorName: name, authorTown: town }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? "Something went wrong. Please try again."); return; }
      setSubmitted(true);
      loadMine();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setTitle(""); setBody(""); setSubmitted(false); };

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {submitted ? (
        <div style={{ textAlign: "center", padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 14, alignItems: "center" }}>
          <div aria-hidden="true" style={{ width: 64, height: 64, borderRadius: "50%", background: "#121F3D", color: "#E3C16F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>✓</div>
          <h1 style={{ fontFamily: serif, fontSize: 34, fontWeight: 600, lineHeight: 1.1, margin: 0 }}>Asante. Your reflection is in.</h1>
          <p role="status" style={{ color: "var(--tm)", lineHeight: 1.6, margin: 0, maxWidth: 400 }}>
            Every post is read before it goes live. You can see where yours stands below, and it will appear on the blog once approved.
          </p>
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            <Link href="/blog" style={{ ...primary, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", boxSizing: "border-box" }}>Back to the blog</Link>
            <button type="button" style={secondary} onClick={reset}>Write another</button>
          </div>
        </div>
      ) : (
        <>
          <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 600, lineHeight: 1.1, margin: "12px 0 0" }}>Share a reflection</h1>
          <p style={{ color: "var(--tm)", margin: 0, fontSize: 13 }}>Signed in as {email}</p>

          <label htmlFor="p-title" style={label}>Title</label>
          <input id="p-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={LIMITS.titleMax} placeholder="e.g. When Church Is the Walk Home" style={field} />

          <span style={label} id="kind-label">Type</span>
          <div role="radiogroup" aria-labelledby="kind-label" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(Object.keys(KINDS) as Kind[]).map(k => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                style={{ minHeight: 44, borderRadius: 999, padding: "0 16px", cursor: "pointer", fontFamily: "Lato,sans-serif", fontSize: 14,
                  border: kind === k ? "1.5px solid #121F3D" : "1px solid var(--border)",
                  background: kind === k ? "#121F3D" : "transparent", color: kind === k ? "#fff" : "var(--t1)", fontWeight: kind === k ? 700 : 400 }}>
                {KINDS[k]}
              </button>
            ))}
          </div>

          <label htmlFor="p-body" style={label}>Your words</label>
          <textarea id="p-body" value={body} onChange={e => setBody(e.target.value)} rows={10}
            placeholder="Write in your own voice. Share a verse that spoke to you and what it means in your life."
            style={{ ...field, padding: "12px 14px", lineHeight: 1.55, resize: "vertical", minHeight: 200 }} />
          <span style={{ alignSelf: "flex-end", fontSize: 12, color: words > LIMITS.wordsMax ? "#7A1A1A" : "var(--tl)" }}>
            {words} / {LIMITS.wordsMax.toLocaleString()} words (at least {LIMITS.wordsMin})
          </span>

          <label htmlFor="p-name" style={label}>Name shown on your post</label>
          <input id="p-name" value={name} onChange={e => setName(e.target.value)} maxLength={LIMITS.nameMax} autoComplete="given-name" placeholder="e.g. Grace W." style={field} />
          <label htmlFor="p-town" style={label}>Town (optional)</label>
          <input id="p-town" value={town} onChange={e => setTown(e.target.value)} maxLength={LIMITS.townMax} placeholder="e.g. Nairobi" style={field} />

          <div style={{ background: "#FBF3DC", border: "1px solid #E6D49A", borderRadius: 12, padding: "12px 14px", color: "#4A4026", fontSize: 13, lineHeight: 1.55 }}>
            <strong style={{ display: "block", color: "#5B410B", marginBottom: 2 }}>Before you submit</strong>
            Keep it rooted in Scripture. No attacks on people, churches or parties. No adverts, web links or phone numbers. Share only what you are happy to make public.
          </div>

          {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
          <button type="button" style={{ ...primary, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
            {busy ? "Sending…" : "Submit for review"}
          </button>
        </>
      )}

      {mine.length > 0 && (
        <div style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
          <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 600, margin: "0 0 8px" }}>Your posts</h2>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {mine.map(m => (
              <li key={m.slug} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", fontSize: 14 }}>
                {m.status === "published"
                  ? <Link href={`/blog/community/${m.slug}`} style={{ color: "var(--t1)" }}>{m.title}</Link>
                  : <span>{m.title}</span>}
                <span style={{ fontSize: 12, fontWeight: 700, color: m.status === "rejected" ? "#7A1A1A" : "var(--tm)", whiteSpace: "nowrap" }}>
                  {m.status === "pending" ? "Waiting for review" : m.status === "published" ? "Published" : "Not published"}
                </span>
              </li>
            ))}
          </ul>
          {mine.some(m => m.status === "rejected" && m.reject_reason) && (
            <p style={{ fontSize: 12, color: "var(--tm)", lineHeight: 1.5 }}>
              Note on a post that wasn&rsquo;t published: {mine.find(m => m.status === "rejected" && m.reject_reason)?.reject_reason}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
