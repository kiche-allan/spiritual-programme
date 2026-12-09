// app/groups/[code]/page.tsx — one group: join, see who has read what, discussion questions, leader tools.
"use client";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { SignInGate } from "@/components/auth/SignInGate";
import { getAuthClient, useAuthState } from "@/lib/auth/client";
import { WEEKS_META } from "@/lib/weeks";
import type { GroupPreview, GroupView } from "@/lib/groups";

const serif = "'Cormorant Garamond',Georgia,serif";
const label: CSSProperties = { fontFamily: "Lato,sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "#8A5F1F" };
const field: CSSProperties = {
  width: "100%", minHeight: 48, boxSizing: "border-box", borderRadius: 10,
  border: "1.5px solid var(--border)", background: "var(--bg2)", color: "var(--t1)",
  padding: "0 14px", fontFamily: "Lato,sans-serif", fontSize: 16,
};
const primary: CSSProperties = {
  minHeight: 48, borderRadius: 999, border: "none", background: "#121F3D", color: "#fff",
  fontFamily: "Lato,sans-serif", fontSize: 14, fontWeight: 700, padding: "0 22px", cursor: "pointer",
};
const gold: CSSProperties = { ...primary, background: "#E8C97A", color: "#1A1610", textDecoration: "none", display: "inline-flex", alignItems: "center" };
const ghost: CSSProperties = { ...primary, background: "transparent", color: "var(--t1)", border: "1.5px solid var(--border)" };
const card: CSSProperties = { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 };

type Data = GroupView | GroupPreview;

export default function GroupPage() {
  const auth = useAuthState();
  const { code } = useParams<{ code: string }>();
  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 820, margin: "0 auto", padding: "104px 20px 80px", fontFamily: "Lato,sans-serif" }}>
        <Link href="/groups" style={{ ...label, color: "var(--tm)", textDecoration: "none", display: "inline-flex", minHeight: 44, alignItems: "center" }}>← All groups</Link>
        {auth.status === "loading" ? <p role="status" style={{ color: "var(--tm)" }}>Loading…</p>
          : auth.status === "signedOut" ? (
            <SignInGate
              nextPath={`/groups/${code}`}
              heading="Sign in to see this group"
              intro="Someone invited you to read together. Sign in, then you can choose to join."
              consent=", and that the people in this group can see which days I have read."
            />
          ) : <Group code={code} />}
      </main>
    </>
  );
}

function Group({ code }: { code: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/groups/${encodeURIComponent(code)}`, { cache: "no-store" });
    if (r.status === 404) { setMissing(true); return; }
    if (!r.ok) { setError("Could not load this group. Please try again."); return; }
    setData(await r.json());
  }, [code]);
  useEffect(() => { void load(); }, [load]);

  if (missing) return <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700 }}>We could not find that group. Check the code and try again.</p>;
  if (error) return <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700 }}>{error}</p>;
  if (!data) return <p role="status" style={{ color: "var(--tm)" }}>Loading…</p>;
  return data.member ? <Member g={data} reload={load} /> : <Join g={data} reload={load} />;
}

function Join({ g, reload }: { g: GroupPreview; reload: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getAuthClient()?.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata as { full_name?: string; name?: string } | undefined;
      setName(n => n || (meta?.full_name ?? meta?.name ?? "").split(" ")[0] || "");
    });
  }, []);
  const join = async () => {
    setError(null);
    if (!ok) { setError("Please tick the box to agree before joining."); return; }
    setBusy(true);
    const r = await fetch(`/api/groups/${g.code}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: name }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(d.error ?? "Something went wrong."); return; }
    await reload();
  };
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={label}>You are invited</div>
      <h1 style={{ fontFamily: serif, fontSize: 40, fontWeight: 600, lineHeight: 1.1, margin: 0 }}>{g.name}</h1>
      <p style={{ color: "var(--tm)", margin: 0 }}>Reading {g.weekTitle} together · {g.memberCount} {g.memberCount === 1 ? "member" : "members"}</p>
      <label htmlFor="j-name" style={{ fontSize: 13, fontWeight: 700 }}>Your first name (shown to the group)</label>
      <input id="j-name" value={name} onChange={e => setName(e.target.value)} maxLength={30} style={field} />
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.5 }}>
        <input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} style={{ width: 22, height: 22, marginTop: 1, flexShrink: 0 }} />
        <span>I understand the group can see my first name and which days of this week I have read. My private reflections are never shared.</span>
      </label>
      <button type="button" onClick={join} disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>Join this group</button>
      {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
    </section>
  );
}

function Member({ g, reload }: { g: GroupView; reload: () => Promise<void> }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qDay, setQDay] = useState(g.nextDay ?? 1);
  const [qText, setQText] = useState(g.questions[String(g.nextDay ?? 1)] ?? "");
  const days = Array.from({ length: g.totalDays }, (_, i) => i + 1);
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/groups/${g.code}` : `/groups/${g.code}`;
  const shownDay = g.nextDay ?? g.totalDays;
  const question = g.questions[String(shownDay)];

  useEffect(() => { setQText(g.questions[String(qDay)] ?? ""); }, [qDay, g.questions]);

  const call = async (url: string, init: RequestInit, after?: () => void) => {
    setError(null);
    const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error ?? "Something went wrong."); return; }
    if (after) after(); else await reload();
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setError("Could not copy. Share this link: " + inviteUrl); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
        <div>
          <div style={label}>Small group</div>
          <h1 style={{ fontFamily: serif, fontSize: 44, fontWeight: 600, lineHeight: 1.05, margin: "6px 0 0" }}>{g.name}</h1>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: "var(--tm)" }}>Invite code <b style={{ letterSpacing: ".12em", color: "var(--t1)" }}>WWG-{g.code}</b></span>
          <button type="button" onClick={copy} style={gold}>{copied ? "Link copied" : "Copy invite link"}</button>
        </div>
      </header>

      <section style={{ background: "linear-gradient(135deg,#142B52,#0C1A33)", color: "#FBF4E6", borderRadius: 16, padding: "22px 26px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", color: "#E8C97A" }}>READING TOGETHER</div>
          <div style={{ fontFamily: serif, fontSize: 30, marginTop: 4 }}>{g.weekTitle}</div>
        </div>
        <Link href={`/week/${g.weekId}/day/${g.nextDay ?? 1}`} style={gold}>{g.nextDay ? `Open Day ${g.nextDay} →` : "Review the week →"}</Link>
      </section>

      <section aria-label="Who has read what">
        <div style={{ ...label, marginBottom: 8 }}>Who has read what</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 420 }}>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: "left", padding: "6px 0", fontSize: 11, color: "var(--tm)", fontWeight: 700 }}>Member</th>
                {days.map(d => <th key={d} scope="col" style={{ fontSize: 11, color: "var(--tm)", fontWeight: 700, padding: "6px 4px" }}>{d}</th>)}
                {g.isLeader && <th scope="col"><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {g.members.map(m => (
                <tr key={m.userId} style={{ borderTop: "1px solid var(--border)" }}>
                  <th scope="row" style={{ textAlign: "left", fontWeight: m.isMe ? 700 : 400, padding: "8px 0", fontSize: 15 }}>
                    {m.name}{m.isLeader ? " · leader" : ""}{m.isMe ? " (you)" : ""}
                  </th>
                  {days.map(d => {
                    const read = m.days.includes(d);
                    return (
                      <td key={d} style={{ textAlign: "center", padding: "6px 4px" }}>
                        <span aria-label={read ? `Day ${d} read` : `Day ${d} not read`} style={{ display: "inline-block", width: 28, height: 28, borderRadius: 14, boxSizing: "border-box", lineHeight: "24px", fontSize: 13, fontWeight: 700, background: read ? "#C08A3E" : "var(--bg2)", color: read ? "#fff" : "transparent", border: `2px solid ${read ? "#C08A3E" : "var(--border)"}` }}>{read ? "✓" : ""}</span>
                      </td>
                    );
                  })}
                  {g.isLeader && (
                    <td style={{ textAlign: "right" }}>
                      {!m.isLeader && <button type="button" style={{ ...ghost, minHeight: 36, fontSize: 12, padding: "0 12px" }}
                        onClick={() => { if (window.confirm(`Remove ${m.name} from the group?`)) void call(`/api/groups/${g.code}/members/${m.userId}`, { method: "DELETE" }); }}>Remove</button>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12, color: "var(--tm)", margin: "10px 0 0" }}>Only ticks are shared. Reflections stay private to each person.</p>
      </section>

      <section style={card} aria-label="Discussion question">
        <div style={label}>Discussion question · Day {shownDay}</div>
        {question
          ? <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 24, lineHeight: 1.4, margin: "10px 0 0" }}>{question}</p>
          : <p style={{ color: "var(--tm)", margin: "10px 0 0" }}>{g.isLeader ? "You have not set a question for this day yet. Add one below." : "The leader has not set a question for this day yet."}</p>}
      </section>

      {g.isLeader ? (
        <section style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }} aria-label="Leader tools">
          <div style={label}>Leader tools</div>
          <label htmlFor="q-day" style={{ fontSize: 13, fontWeight: 700 }}>Question for day</label>
          <select id="q-day" value={qDay} onChange={e => setQDay(Number(e.target.value))} style={field}>
            {days.map(d => <option key={d} value={d}>Day {d}</option>)}
          </select>
          <label htmlFor="q-text" style={{ fontSize: 13, fontWeight: 700 }}>Question (leave empty to remove)</label>
          <textarea id="q-text" value={qText} onChange={e => setQText(e.target.value)} maxLength={300} rows={3} style={{ ...field, padding: 12, minHeight: 90 }} />
          <button type="button" style={primary} onClick={() => void call(`/api/groups/${g.code}/question`, { method: "PUT", body: JSON.stringify({ day: qDay, question: qText }) })}>Save question</button>

          <label htmlFor="q-week" style={{ fontSize: 13, fontWeight: 700, marginTop: 8 }}>Change the week (this clears the questions)</label>
          <select id="q-week" value={g.weekId} style={field}
            onChange={e => { if (window.confirm("Change the week? Your discussion questions will be cleared.")) void call(`/api/groups/${g.code}`, { method: "PATCH", body: JSON.stringify({ weekId: Number(e.target.value) }) }); }}>
            {[...WEEKS_META].sort((a, b) => b.id - a.id).map(w => <option key={w.id} value={w.id}>{w.subtitle}: {w.title}</option>)}
          </select>
          <button type="button" style={{ ...ghost, color: "#7A1A1A", borderColor: "#7A1A1A", marginTop: 8 }}
            onClick={() => { if (window.confirm("Close this group for everyone? This cannot be undone.")) void call(`/api/groups/${g.code}`, { method: "DELETE" }, () => router.push("/groups")); }}>Close group</button>
        </section>
      ) : (
        <button type="button" style={{ ...ghost, alignSelf: "flex-start" }}
          onClick={() => { if (window.confirm("Leave this group?")) void call(`/api/groups/${g.code}/leave`, { method: "POST", body: "{}" }, () => router.push("/groups")); }}>Leave group</button>
      )}
      {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
    </div>
  );
}
