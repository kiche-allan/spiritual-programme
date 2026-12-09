// app/week/[id]/DayReader.tsx
"use client";
import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { Clock, Share2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { DaySidebar } from "@/components/week/DaySidebar";
import { VerseCard } from "@/components/week/VerseCard";
import { DayPractices } from "@/components/week/DayPractices";
import { CardPhoto } from "@/components/ui/CardPhoto";
import { placeholderPhoto } from "@/lib/card-image";
import { ThemeBadge } from "@/components/ui/ThemeBadge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ReadingProgress } from "@/components/ui/ReadingProgress";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/button";
import ShareButton from "@/components/ShareButton";
import { ReflectionWall } from "@/components/community/ReflectionWall";
import { MyNotes } from "@/components/notes/MyNotes";
import { SaveProgressNudge } from "@/components/save/SaveProgressNudge";
import { useProgress } from "@/hooks/useProgress";
import { useToast } from "@/hooks/useToast";
import { trackEvent } from "@/lib/analytics";
import type { WeekMeta } from "@/lib/weeks";
import type { DayContent } from "@/lib/content/types";
import { WEEKS_META } from "@/lib/weeks";

interface Props {
  meta: WeekMeta;
  days: DayContent[];
  /** Day number from a /week/N/day/D link. */
  initialDay?: number;
}

function getReadMinutes(day: DayContent): number {
  const text = [
    ...day.verses.map(v => v.text),
    ...day.revelation,
    ...day.prayers,
    day.amen,
    ...day.practices,
  ].join(" ");
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function DayReader({ meta, days, initialDay }: Props) {
  const weekId = meta.id;
  const [cur, setCur] = useState(() => {
    const i = days.findIndex(d => d.num === initialDay);
    return i >= 0 ? i : 0;
  });
  const { toggle, doneCount, pct, isDone } = useProgress(weekId, days.length);
  const { toast } = useToast();

  const handleToggle = useCallback((dayNum: number) => {
    toggle(dayNum);
    const nowDone = !isDone(dayNum);
    toast({ description: nowDone ? "✓ Day marked complete" : "Day unmarked", duration: 2500 });
    if (nowDone) {
      trackEvent("devotional.day.completed", { weekId, dayNum, weekTitle: meta.title });
    }
  }, [toggle, isDone, toast, weekId, meta.title]);

  const handleSelect = (i: number) => {
    setCur(i);
    window.history.replaceState(null, "", `/week/${weekId}/day/${days[i].num}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const prevW = WEEKS_META.find(w => w.id === weekId - 1);
  const nextW = WEEKS_META.find(w => w.id === weekId + 1);

  useEffect(() => {
    const dayParam = new URLSearchParams(window.location.search).get("day");
    if (!dayParam) return;
    const dayNum = parseInt(dayParam, 10);
    const idx = days.findIndex(d => d.num === dayNum);
    if (idx >= 0) {
      setCur(idx);
      window.history.replaceState(null, "", `/week/${weekId}/day/${dayNum}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (days.length === 0) return;
    trackEvent("devotional.day.viewed", {
      weekId,
      dayNum: days[cur].num,
      weekTitle: meta.title,
    });
  }, [weekId, cur, days, meta.title]);

  // ── Guards ──────────────────────────────────────────────────────────────────
  if (days.length === 0) return (
    <>
      <Navbar />
      <div style={{ padding: "120px 24px", textAlign: "center", color: "var(--tm)" }}>
        <h2 style={{
          fontFamily: "'Cormorant Garamond',Georgia,serif",
          fontSize: "2rem", color: "var(--t1)", marginBottom: 12,
        }}>
          {meta.title}
        </h2>
        <p>Content for this week is coming soon.</p>
        <Link href="/" style={{ display: "inline-block", marginTop: 20, color: "var(--t1)", fontWeight: 700 }}>
          ← All Weeks
        </Link>
      </div>
    </>
  );

  const day = days[cur];
  const dayDone = isDone(day.num);
  const readMinutes = getReadMinutes(day);

  const handleShareDay = async () => {
    const shareUrl = `${window.location.origin}/week/${weekId}/day/${day.num}`;
    const shareText = `${day.title} — Walking With God`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareText, text: `${shareText}\n${shareUrl}` });
      } catch {
        // user cancelled the native share sheet
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast({ description: "Link copied to clipboard", duration: 4000 });
      } catch {}
    }
  };

  return (
    <>
      <ReadingProgress />
      <Navbar />

      {/* WEEK HERO */}
      <header style={{
        background: "var(--hero)", color: "var(--hero-t)",
        padding: "90px 24px 52px", position: "relative", overflow: "hidden",
      }}>
        <CardPhoto src={placeholderPhoto(`week-${meta.id}`, 1600, 800)} scrim="strong" />
        <div style={{ maxWidth: 800, margin: "0 auto", position: "relative", zIndex: 1 }}>
          <a href="/" style={{
            display: "inline-block", fontSize: 12, fontWeight: 700,
            letterSpacing: ".08em", textTransform: "uppercase",
            color: "var(--hero-a)", textDecoration: "none",
            marginBottom: 18, opacity: .7,
          }}>
            ← All Weeks
          </a>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: ".2em",
            textTransform: "uppercase", color: "var(--hero-a)", marginBottom: 8,
          }}>
            {meta.subtitle}
          </div>
          <h1 style={{
            fontFamily: "'Cormorant Garamond',Georgia,serif",
            fontSize: "clamp(2rem,5vw,3.2rem)",
            fontWeight: 300, lineHeight: 1.18, marginBottom: 10,
          }}>
            {meta.title}
          </h1>
          <p style={{
            fontFamily: "'Cormorant Garamond',Georgia,serif",
            fontSize: "1rem", fontStyle: "italic",
            color: "var(--hero-a)", opacity: .8, marginBottom: 22,
          }}>
            &ldquo;{meta.heroVerse}&rdquo; — {meta.heroRef}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
            {meta.themes.map(t => (
              <ThemeBadge key={t.label} theme={t} showDays />
            ))}
          </div>
          <div style={{ maxWidth: 380 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{
                fontSize: 11, color: "var(--hero-a)",
                fontWeight: 700, letterSpacing: ".06em", opacity: .8,
              }}>
                {doneCount === 0 ? "Not started"
                  : doneCount === days.length ? "✓ Complete!"
                  : `${doneCount} of ${days.length} days`}
              </span>
              <span style={{ fontSize: 11, color: "var(--hero-a)", opacity: .6 }}>{pct}%</span>
            </div>
            <ProgressBar pct={pct} />
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", minHeight: "70vh" }}>

        <DaySidebar
          days={days}
          current={cur}
          progress={isDone}
          onSelect={handleSelect}
          onToggle={handleToggle}
        />

        {/* DAY CONTENT */}
        <main style={{
          flex: 1, padding: "2.5rem 2rem 4rem",
          borderLeft: "1px solid var(--border)", minWidth: 0,
        }}>

          {/* ── STICKY DAY NAVIGATION ── */}
          <div style={{
            position: "sticky",
            top: 60,
            zIndex: 50,
            background: "var(--bg)",
            borderBottom: "1px solid var(--border)",
            marginBottom: "1.5rem",
            marginLeft: "-2rem",
            marginRight: "-2rem",
            paddingLeft: "2rem",
            paddingRight: "2rem",
            paddingTop: "10px",
            paddingBottom: "10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <NavBtn
              label="← Previous"
              disabled={cur === 0}
              onClick={() => handleSelect(cur - 1)}
            />

            {/* Day indicator with dots */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <span style={{
                fontSize: 11, color: "var(--tl)", fontWeight: 700,
                letterSpacing: ".1em", textTransform: "uppercase",
              }}>
                Day {cur + 1} of {days.length}
              </span>
              {/* Dot indicators */}
              <div style={{ display: "flex", gap: 5 }}>
                {days.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    style={{
                      width: i === cur ? 20 : 7,
                      height: 7,
                      borderRadius: 4,
                      border: "none",
                      background: i === cur ? day.accent : "var(--border)",
                      cursor: "pointer",
                      padding: 0,
                      transition: "all .25s ease",
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button
                variant="outline"
                size="sm"
                onClick={handleShareDay}
                aria-label="Share this day"
                className="gap-1.5 text-xs font-bold tracking-wide uppercase min-w-[44px] min-h-[44px]"
              >
                <Share2 className="h-3.5 w-3.5" />
              </Button>
              <NavBtn
                label="Next →"
                disabled={cur === days.length - 1}
                onClick={() => handleSelect(cur + 1)}
              />
            </div>
          </div>

          {/* Day progress indicator */}
          <div style={{ marginBottom: "1rem" }}>
            <div style={{
              fontSize: 11, fontWeight: 700, letterSpacing: ".08em",
              textTransform: "uppercase", color: "var(--tl)", marginBottom: 6,
            }}>
              Day {cur + 1} of {days.length}
            </div>
            <div style={{
              width: "100%", height: 3, borderRadius: 999,
              background: "var(--bg3)", overflow: "hidden",
            }}>
              <div style={{
                height: "100%", width: `${pct}%`,
                background: "#E8C97A", borderRadius: 999,
                transition: "width .4s ease",
              }} />
            </div>
          </div>

          {/* Day header */}
          <div style={{
            display: "flex", alignItems: "flex-start", gap: 16,
            marginBottom: "2rem", paddingBottom: "1.5rem",
            borderBottom: "1px solid var(--border)", flexWrap: "wrap",
          }}>
            <div style={{
              width: 60, height: 60, borderRadius: 14, flexShrink: 0,
              background: day.bg, border: `1.5px solid ${day.accent}`,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", lineHeight: 1.1,
            }}>
              <span style={{
                fontSize: 10, fontWeight: 700,
                textTransform: "uppercase", letterSpacing: ".1em", color: day.accent,
              }}>
                {day.abbr}
              </span>
              <span style={{
                fontFamily: "'Cormorant Garamond',Georgia,serif",
                fontSize: 28, fontWeight: 600, color: day.accent,
              }}>
                {day.num}
              </span>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{
                fontFamily: "'Cormorant Garamond',Georgia,serif",
                fontSize: "clamp(1.5rem,3vw,2.2rem)",
                fontWeight: 400, color: "var(--t1)", lineHeight: 1.2, marginBottom: 4,
              }}>
                {day.title}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div style={{
                  fontSize: 11, fontWeight: 700,
                  letterSpacing: ".1em", textTransform: "uppercase", color: day.accent,
                }}>
                  {day.theme}
                </div>
                <div style={{
                  display: "flex", alignItems: "center", gap: 4,
                  fontSize: 12, color: "var(--tl)", fontFamily: "Lato,sans-serif",
                }}>
                  <Clock size={12} strokeWidth={2} />
                  {readMinutes} min read
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
              <ShareButton title={`Day ${day.num}: ${day.title}`} text={day.revelation[0]} />
              <button
                onClick={() => handleToggle(day.num)}
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "7px 14px", borderRadius: 8,
                  border: `1.5px solid ${dayDone ? day.accent : "var(--border)"}`,
                  background: dayDone ? day.accent : "transparent",
                  color: dayDone ? "#fff" : "var(--tm)",
                  fontSize: 12, fontWeight: 700, letterSpacing: ".06em",
                  textTransform: "uppercase", cursor: "pointer",
                  fontFamily: "Lato,sans-serif", transition: "all .2s",
                }}
              >
                {dayDone ? "✓ Done" : "Mark Done"}
              </button>
            </div>
          </div>

          <SaveProgressNudge />

          {/* Scriptures */}
          <section style={{ marginBottom: "1.75rem" }}>
            <SectionLabel label="Three Scriptures" color={day.accent} />
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {day.verses.map(v => (
                <VerseCard key={v.label} verse={v} accent={day.accent} bg={day.bg} />
              ))}
            </div>
          </section>

          {/* Revelation */}
          <section style={{ marginBottom: "1.75rem" }}>
            <SectionLabel label="Revelation" color={day.accent} />
            <div style={{ fontSize: 15, lineHeight: 1.85, color: "var(--t2)" }}>
              {day.revelation.map((p, i) => (
                <p key={i} style={{ marginBottom: ".9rem" }}>{p}</p>
              ))}
            </div>
          </section>

          {/* Prayer */}
          <section style={{ marginBottom: "1.75rem" }}>
            <SectionLabel label="Morning Prayer" color={day.accent} />
            <div style={{
              background: "var(--bg2)", border: "1px solid var(--border)",
              borderRadius: 12, padding: "1.5rem",
            }}>
              {day.prayers.map((p, i) => (
                <p key={i} style={{
                  fontFamily: "'Cormorant Garamond',Georgia,serif",
                  fontSize: "0.95rem", lineHeight: 1.9,
                  color: "var(--t2)", fontStyle: "italic", marginBottom: ".85rem",
                }}>
                  {p}
                </p>
              ))}
              <p style={{
                fontFamily: "'Cormorant Garamond',Georgia,serif",
                fontSize: "1rem", fontStyle: "normal",
                fontWeight: 600, color: "var(--t1)",
              }}>
                {day.amen}
              </p>
            </div>
          </section>

          {/* Practices */}
          <section style={{ marginBottom: "1.75rem" }}>
            <SectionLabel label="Daily Practices" color={day.accent} />
            <DayPractices practices={day.practices} accent={day.accent} />
          </section>

          {/* Private notes */}
          <MyNotes
            weekId={weekId}
            dayNum={day.num}
            prompt={day.practices.find(p => p.startsWith("Journal:"))?.replace(/^Journal:\s*/, "")}
          />

          {/* Community */}
          <section style={{ marginBottom: "1.75rem" }}>
            <ReflectionWall weekId={weekId} dayNum={day.num} />
          </section>


        </main>
      </div>

      {/* WEEK NAVIGATION */}
      <div style={{
        background: "var(--bg2)", borderTop: "1px solid var(--border)",
        padding: "28px 24px",
      }}>
        <div style={{
          maxWidth: 1100, margin: "0 auto",
          display: "flex", justifyContent: "space-between",
          alignItems: "center", gap: 16, flexWrap: "wrap",
        }}>
          {prevW ? (
            <Link href={`/week/${prevW.id}`} prefetch style={{ textDecoration: "none" }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: ".14em",
                textTransform: "uppercase", color: "var(--tl)", marginBottom: 4,
              }}>← Previous Week</div>
              <div style={{
                fontFamily: "'Cormorant Garamond',Georgia,serif",
                fontSize: "1.1rem", color: "var(--t1)",
              }}>{prevW.title}</div>
            </Link>
          ) : <div />}

          <Link href="/" style={{
            fontSize: 12, fontWeight: 700, letterSpacing: ".08em",
            textTransform: "uppercase", color: "var(--tm)", textDecoration: "none",
          }}>
            All Weeks
          </Link>

          {nextW ? (
            <Link href={`/week/${nextW.id}`} prefetch style={{ textDecoration: "none", textAlign: "right" }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: ".14em",
                textTransform: "uppercase", color: "var(--tl)", marginBottom: 4,
              }}>Next Week →</div>
              <div style={{
                fontFamily: "'Cormorant Garamond',Georgia,serif",
                fontSize: "1.1rem", color: "var(--t1)",
              }}>{nextW.title}</div>
            </Link>
          ) : <div />}
        </div>
      </div>

      <footer style={{
        background: "var(--hero)", color: "var(--hero-a)",
        textAlign: "center", padding: "28px 24px", fontSize: 13,
      }}>
        <p style={{
          fontFamily: "'Cormorant Garamond',Georgia,serif",
          fontSize: "1.05rem", fontStyle: "italic", marginBottom: 6,
        }}>
          &ldquo;{meta.heroVerse}&rdquo;
        </p>
        <p style={{
          fontSize: 11, fontWeight: 700,
          letterSpacing: ".1em", textTransform: "uppercase", opacity: .6,
        }}>
          {meta.heroRef}
        </p>
      </footer>

      <style>{`
        @media(max-width:720px){
          .hide-mobile{display:none!important}
          main{border-left:none!important;padding:1.5rem 1rem 3rem!important}
        }
      `}</style>
    </>
  );
}

function NavBtn({ label, disabled, onClick }: {
  label: string; disabled: boolean; onClick: () => void;
}) {
  return (
    <Button
      variant={disabled ? "ghost" : "default"}
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className="font-bold tracking-wide text-xs uppercase min-h-[48px] min-w-[48px]"
    >
      {label}
    </Button>
  );
}
