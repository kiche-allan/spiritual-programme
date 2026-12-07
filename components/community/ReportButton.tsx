"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuthState } from "@/lib/auth/client";

export function ReportButton({ slug }: { slug: string }) {
  const auth = useAuthState();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const link: React.CSSProperties = {
    fontFamily: "Lato,sans-serif", fontSize: 13, fontWeight: 700, color: "var(--tm)",
    minHeight: 44, display: "inline-flex", alignItems: "center", background: "none", border: "none",
    textDecoration: "underline", cursor: "pointer", padding: 0,
  };

  if (state === "done") return <span role="status" style={{ ...link, textDecoration: "none" }}>Thank you. We will look at this post.</span>;
  if (auth.status !== "signedIn")
    return <Link href="/blog/write" style={link}>Sign in to report this post</Link>;

  return (
    <>
      <button
        type="button"
        style={link}
        disabled={state === "sending"}
        onClick={async () => {
          setState("sending");
          try {
            const r = await fetch("/api/community-posts/report", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slug }),
            });
            setState(r.ok ? "done" : "error");
          } catch { setState("error"); }
        }}
      >
        Report this post
      </button>
      {state === "error" && <span role="alert" style={{ fontSize: 12, color: "#7A1A1A", marginLeft: 8 }}>Could not send. Try again.</span>}
    </>
  );
}
