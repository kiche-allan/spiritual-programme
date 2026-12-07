// app/admin/posts/page.tsx — the review queue. Only emails in ADMIN_EMAILS get through the API.
"use client";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useAuthState } from "@/lib/auth/client";

type Status = "pending" | "published" | "rejected";
interface Row {
  id: string; slug: string; title: string; kind: string; body: string;
  author_name: string; author_town: string | null; status: Status;
  reject_reason: string | null; created_at: string; reports: number;
}

const serif = "'Cormorant Garamond',Georgia,serif";
const btn: CSSProperties = { flex: 1, minHeight: 44, borderRadius: 999, fontFamily: "Lato,sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer" };
const fieldStyle: CSSProperties = { width: "100%", boxSizing: "border-box", borderRadius: 10, border: "1.5px solid var(--border)", background: "var(--bg2)", color: "var(--t1)", padding: "10px 12px", fontFamily: "Lato,sans-serif", fontSize: 15 };

export default function AdminPostsPage() {
  const auth = useAuthState();
  const [tab, setTab] = useState<Status>("pending");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (status: Status) => {
    setRows(null); setError(null);
    const r = await fetch(`/api/community-posts/admin?status=${status}`);
    if (r.status === 403 || r.status === 401) { setDenied(true); return; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error ?? "Could not load posts."); return; }
    setRows(d.posts ?? []);
  }, []);

  useEffect(() => { if (auth.status === "signedIn") load(tab); }, [auth.status, tab, load]);

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "104px 20px 80px", fontFamily: "Lato,sans-serif" }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".22em", color: "var(--tm)" }}>ADMIN</span>
        <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 600, margin: "4px 0 16px" }}>Review queue</h1>

        {auth.status === "loading" && <p role="status">Loading…</p>}
        {auth.status === "signedOut" && <p>Please <Link href="/blog/write" style={{ color: "var(--t1)" }}>sign in</Link> with your admin account first.</p>}
        {denied && <p role="alert">This account is not allowed to review posts.</p>}

        {auth.status === "signedIn" && !denied && (
          <>
            <div role="tablist" style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {(["pending", "published", "rejected"] as Status[]).map(s => (
                <button key={s} role="tab" aria-selected={tab === s} onClick={() => setTab(s)}
                  style={{ minHeight: 40, padding: "0 16px", borderRadius: 999, cursor: "pointer", fontSize: 13, textTransform: "capitalize",
                    border: tab === s ? "1.5px solid #121F3D" : "1px solid var(--border)",
                    background: tab === s ? "#121F3D" : "transparent", color: tab === s ? "#fff" : "var(--t1)", fontWeight: tab === s ? 700 : 400 }}>
                  {s}
                </button>
              ))}
            </div>
            {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700 }}>{error}</p>}
            {rows === null && !error && <p role="status">Loading…</p>}
            {rows?.length === 0 && <p style={{ color: "var(--tm)" }}>Nothing here.</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {rows?.map(r => <Item key={r.id} row={r} onDone={() => load(tab)} />)}
            </div>
          </>
        )}
      </main>
    </>
  );
}

function Item({ row, onDone }: { row: Row; onDone: () => void }) {
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [title, setTitle] = useState(row.title);
  const [body, setBody] = useState(row.body);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const act = async (action: "approve" | "reject" | "unpublish", extra: Record<string, unknown> = {}) => {
    setBusy(true); setErr(null);
    const r = await fetch("/api/community-posts/admin", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, action, ...extra }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(d.error ?? "Could not save."); return; }
    onDone();
  };

  const by = `${row.author_name}${row.author_town ? ` · ${row.author_town}` : ""} · ${row.kind} · ${new Date(row.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  const hasLink = /(https?:\/\/|www\.)/i.test(row.body);

  return (
    <article style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
      {(row.reports > 0 || hasLink) && (
        <span style={{ alignSelf: "flex-start", fontSize: 11, fontWeight: 700, background: "#FBE1E1", color: "#7A1A1A", borderRadius: 999, padding: "4px 10px" }}>
          {row.reports > 0 ? `${row.reports} report${row.reports > 1 ? "s" : ""}` : "Contains a link"}
        </span>
      )}
      {editing ? (
        <>
          <label style={{ fontSize: 12, fontWeight: 700 }} htmlFor={`t-${row.id}`}>Title</label>
          <input id={`t-${row.id}`} value={title} onChange={e => setTitle(e.target.value)} style={fieldStyle} />
          <label style={{ fontSize: 12, fontWeight: 700 }} htmlFor={`b-${row.id}`}>Body</label>
          <textarea id={`b-${row.id}`} value={body} onChange={e => setBody(e.target.value)} rows={12} style={{ ...fieldStyle, lineHeight: 1.5 }} />
        </>
      ) : (
        <>
          <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 600, margin: 0 }}>{row.title}</h2>
          <span style={{ fontSize: 12, color: "var(--tm)" }}>{by}</span>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--tm)", whiteSpace: "pre-line" }}>
            {open ? row.body : `${row.body.slice(0, 260)}${row.body.length > 260 ? "…" : ""}`}
          </p>
          {row.body.length > 260 && (
            <button type="button" onClick={() => setOpen(o => !o)} style={{ alignSelf: "flex-start", minHeight: 44, background: "none", border: "none", textDecoration: "underline", cursor: "pointer", fontWeight: 700, color: "var(--t1)" }}>
              {open ? "Show less" : "Read all"}
            </button>
          )}
        </>
      )}
      {rejecting && (
        <>
          <label style={{ fontSize: 12, fontWeight: 700 }} htmlFor={`r-${row.id}`}>Note to the author (optional)</label>
          <input id={`r-${row.id}`} value={reason} onChange={e => setReason(e.target.value)} maxLength={300} placeholder="e.g. Please remove the church name and resubmit." style={fieldStyle} />
        </>
      )}
      {err && <p role="alert" style={{ margin: 0, color: "#7A1A1A", fontWeight: 700, fontSize: 13 }}>{err}</p>}

      <div style={{ display: "flex", gap: 8 }}>
        {row.status === "published" ? (
          <>
            <Link href={`/blog/community/${row.slug}`} style={{ ...btn, display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #121F3D", color: "var(--t1)", textDecoration: "none" }}>View</Link>
            <button type="button" disabled={busy} onClick={() => act("unpublish", { reason: "Removed after review." })} style={{ ...btn, border: "1.5px solid #7A1A1A", background: "transparent", color: "#7A1A1A" }}>Unpublish</button>
          </>
        ) : rejecting ? (
          <>
            <button type="button" disabled={busy} onClick={() => act("reject", { reason })} style={{ ...btn, border: "none", background: "#7A1A1A", color: "#fff" }}>Confirm reject</button>
            <button type="button" onClick={() => setRejecting(false)} style={{ ...btn, border: "1.5px solid var(--border)", background: "transparent", color: "var(--t1)" }}>Cancel</button>
          </>
        ) : (
          <>
            <button type="button" disabled={busy}
              onClick={() => act("approve", editing ? { title, body } : {})}
              style={{ ...btn, border: "none", background: "#121F3D", color: "#fff" }}>
              {editing ? "Save and approve" : "Approve"}
            </button>
            <button type="button" onClick={() => setEditing(e => !e)} style={{ ...btn, border: "1.5px solid #121F3D", background: "transparent", color: "var(--t1)" }}>{editing ? "Cancel edit" : "Edit"}</button>
            {row.status === "pending" && (
              <button type="button" onClick={() => setRejecting(true)} style={{ ...btn, border: "1.5px solid #7A1A1A", background: "transparent", color: "#7A1A1A" }}>Reject</button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
