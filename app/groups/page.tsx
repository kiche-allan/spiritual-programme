// app/groups/page.tsx — my small groups, start a group, join with a code.
"use client";
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { SignInGate } from "@/components/auth/SignInGate";
import { getAuthClient, useAuthState } from "@/lib/auth/client";
import { WEEKS_META } from "@/lib/weeks";
import { normaliseCode, type GroupListItem } from "@/lib/groups";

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
const card: CSSProperties = { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 };

export default function GroupsPage() {
  const auth = useAuthState();
  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "104px 20px 80px", fontFamily: "Lato,sans-serif" }}>
        {auth.status === "loading" ? <p role="status" style={{ color: "var(--tm)" }}>Loading…</p>
          : auth.status === "signedOut" ? (
            <SignInGate
              nextPath="/groups"
              heading="Read together in a small group"
              intro="Start a group for your Bible study or youth team, pick a week, and see who has read each day. Reading on your own never needs an account."
              consent=", and that the people in my group can see which days I have read."
            />
          ) : <Home />}
      </main>
    </>
  );
}

function Home() {
  const router = useRouter();
  const [groups, setGroups] = useState<GroupListItem[] | null>(null);
  const [name, setName] = useState("");
  const [weekId, setWeekId] = useState<number>(Math.max(...WEEKS_META.map(w => w.id)));
  const [display, setDisplay] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/groups").then(r => (r.ok ? r.json() : { groups: [] })).then(d => setGroups(d.groups ?? [])).catch(() => setGroups([]));
    getAuthClient()?.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata as { full_name?: string; name?: string } | undefined;
      const first = (meta?.full_name ?? meta?.name ?? "").split(" ")[0];
      setDisplay(d => d || first || "");
    });
  }, []);

  const create = async () => {
    setError(null); setBusy(true);
    try {
      const r = await fetch("/api/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, weekId, displayName: display }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? "Something went wrong."); return; }
      router.push(`/groups/${d.code}`);
    } finally { setBusy(false); }
  };

  const join = () => {
    const c = normaliseCode(code);
    if (!c) { setError("That code should be 6 letters or numbers, like WWG-7K4P2X."); return; }
    router.push(`/groups/${c}`);
  };

  const weeks = [...WEEKS_META].sort((a, b) => b.id - a.id);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <header>
        <h1 style={{ fontFamily: serif, fontSize: 40, fontWeight: 600, lineHeight: 1.1, margin: "0 0 8px" }}>Small groups</h1>
        <p style={{ color: "var(--tm)", lineHeight: 1.6, margin: 0 }}>Read the same week together. Your group sees which days you have read. Your private reflections are never shared.</p>
      </header>

      <section aria-label="My groups" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {groups === null ? <p role="status" style={{ color: "var(--tm)" }}>Loading your groups…</p>
          : groups.length === 0 ? <p style={{ color: "var(--tm)", margin: 0 }}>You are not in a group yet. Start one below, or join with a code.</p>
          : groups.map(g => (
            <Link key={g.code} href={`/groups/${g.code}`} style={{ ...card, textDecoration: "none", color: "inherit", display: "block" }}>
              <div style={{ fontFamily: serif, fontSize: 24, fontWeight: 600 }}>{g.name}</div>
              <div style={{ fontSize: 13, color: "var(--tm)", marginTop: 4 }}>{g.weekTitle} · {g.memberCount} {g.memberCount === 1 ? "member" : "members"}{g.isLeader ? " · You lead this group" : ""}</div>
            </Link>
          ))}
      </section>

      <section aria-label="Join a group" style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
        <label htmlFor="g-code" style={label}>Join with an invite code</label>
        <div style={{ display: "flex", gap: 10 }}>
          <input id="g-code" value={code} onChange={e => setCode(e.target.value)} placeholder="WWG-7K4P2X" autoCapitalize="characters" style={field} />
          <button type="button" onClick={join} style={{ ...primary, width: "auto", minWidth: 100 }}>Join</button>
        </div>
      </section>

      <section aria-label="Start a group" style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ fontFamily: serif, fontSize: 28, fontWeight: 600, margin: 0 }}>Start a group</h2>
        <label htmlFor="g-name" style={label}>Group name</label>
        <input id="g-name" value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder="Youth Team Bible Study" style={field} />
        <label htmlFor="g-week" style={label}>Which week will you read?</label>
        <select id="g-week" value={weekId} onChange={e => setWeekId(Number(e.target.value))} style={field}>
          {weeks.map(w => <option key={w.id} value={w.id}>{w.subtitle}: {w.title}</option>)}
        </select>
        <label htmlFor="g-display" style={label}>Your first name (shown to the group)</label>
        <input id="g-display" value={display} onChange={e => setDisplay(e.target.value)} maxLength={30} style={field} />
        <button type="button" onClick={create} disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>Create group</button>
      </section>
      {error && <p role="alert" style={{ color: "#7A1A1A", fontWeight: 700, fontSize: 14, margin: 0 }}>{error}</p>}
    </div>
  );
}
