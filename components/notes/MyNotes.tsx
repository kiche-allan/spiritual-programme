"use client";
// Private reflection notes for one day. Saved on this device first; synced to the
// reader's account (only they can read it) when they are signed in.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getAuthClient, lsGet, lsSet, useAuthState } from "@/lib/auth/client";

const STORE = "wwg_notes_v1";
const MAX = 5000;

type Local = Record<string, { body: string; at: number }>;
function readLocal(): Local {
  try { const v = JSON.parse(lsGet(STORE) ?? "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
function writeLocal(key: string, body: string, at: number) {
  const all = readLocal();
  if (body.trim() === "") delete all[key]; else all[key] = { body, at };
  lsSet(STORE, JSON.stringify(all));
}

export function MyNotes({ weekId, dayNum, prompt }: { weekId: number; dayNum: number; prompt?: string }) {
  const auth = useAuthState();
  const key = `${weekId}:${dayNum}`;
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "device" | "synced" | "error">("idle");
  const timers = useRef<{ local?: ReturnType<typeof setTimeout>; remote?: ReturnType<typeof setTimeout> }>({});
  const latest = useRef({ text: "", at: 0 });

  // Load this day's note whenever the day changes.
  useEffect(() => {
    const rec = readLocal()[key];
    setText(rec?.body ?? "");
    latest.current = { text: rec?.body ?? "", at: rec?.at ?? 0 };
    setStatus(rec ? "device" : "idle");
  }, [key]);

  const push = useCallback(async (body: string, at: number) => {
    const c = getAuthClient();
    if (!c) return;
    try {
      const { data } = await c.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return;
      if (body.trim() === "") {
        const { error } = await c.from("day_notes").delete().match({ user_id: uid, week: weekId, day: dayNum });
        if (error) throw error;
      } else {
        const { error } = await c.from("day_notes").upsert({ user_id: uid, week: weekId, day: dayNum, body, updated_at: new Date(at).toISOString() });
        if (error) throw error;
      }
      setStatus("synced");
    } catch { setStatus("error"); }
  }, [weekId, dayNum]);

  // When signed in: pull the account copy and keep whichever is newer.
  useEffect(() => {
    if (auth.status !== "signedIn") return;
    const c = getAuthClient();
    if (!c) return;
    let cancelled = false;
    (async () => {
      try {
        const { data: s } = await c.auth.getSession();
        const uid = s.session?.user.id;
        if (!uid) return;
        const { data, error } = await c.from("day_notes").select("body, updated_at").match({ user_id: uid, week: weekId, day: dayNum }).maybeSingle();
        if (error || cancelled) { if (error) setStatus("error"); return; }
        const remoteAt = data ? new Date(data.updated_at as string).getTime() : 0;
        const local = latest.current;
        if (data && remoteAt > local.at) {
          setText(data.body as string);
          latest.current = { text: data.body as string, at: remoteAt };
          writeLocal(key, data.body as string, remoteAt);
          setStatus("synced");
        } else if (local.text.trim() !== "" && local.at > remoteAt) {
          await push(local.text, local.at);
        } else if (data) setStatus("synced");
      } catch { if (!cancelled) setStatus("error"); }
    })();
    return () => { cancelled = true; };
  }, [auth.status, key, weekId, dayNum, push]);

  useEffect(() => () => { clearTimeout(timers.current.local); clearTimeout(timers.current.remote); }, []);

  const onChange = (value: string) => {
    const body = value.slice(0, MAX);
    const at = Date.now();
    setText(body);
    latest.current = { text: body, at };
    clearTimeout(timers.current.local);
    timers.current.local = setTimeout(() => { writeLocal(key, body, at); setStatus("device"); }, 500);
    if (auth.status === "signedIn") {
      clearTimeout(timers.current.remote);
      timers.current.remote = setTimeout(() => { void push(body, at); }, 1500);
    }
  };

  const signedIn = auth.status === "signedIn";
  const statusText =
    status === "error" ? "Saved on this device. Could not sync just now."
    : status === "synced" ? "✓ Saved to your account"
    : status === "device" ? (signedIn ? "✓ Saved on this device" : "✓ Saved on this device")
    : "Nothing saved yet";

  return (
    <section aria-label="My reflection" style={{ margin: "32px 0", fontFamily: "Lato,sans-serif" }}>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px 18px 14px" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "#8A5F1F" }}>My reflection</div>
        <p style={{ fontSize: 13, color: "var(--tm)", margin: "6px 0 10px" }}>Private. Only you can see this.</p>
        {prompt && <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--t1)", margin: "0 0 10px", borderLeft: "3px solid #E8C97A", paddingLeft: 12 }}>{prompt}</p>}
        <label htmlFor={`note-${key}`} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Your private reflection for this day</label>
        <textarea
          id={`note-${key}`}
          value={text}
          onChange={e => onChange(e.target.value)}
          maxLength={MAX}
          rows={5}
          placeholder="Write what God is saying to you today…"
          style={{ width: "100%", boxSizing: "border-box", minHeight: 120, resize: "vertical", borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg)", color: "var(--t1)", padding: 12, fontFamily: "Lato,sans-serif", fontSize: 16, lineHeight: 1.5 }}
        />
        <div role="status" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 10, fontSize: 12, color: "var(--tm)" }}>
          <span>{statusText}</span>
          {!signedIn && auth.status !== "loading" && (
            <Link href="/settings" style={{ fontWeight: 700, color: "var(--t1)" }}>Sign in to keep across devices</Link>
          )}
        </div>
      </div>
    </section>
  );
}
