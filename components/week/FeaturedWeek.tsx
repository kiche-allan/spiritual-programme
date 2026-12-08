import Link from "next/link";
import { shadeColor } from "@/lib/utils";
import type { WeekMeta } from "@/lib/weeks";
import { CardPhoto } from "@/components/ui/CardPhoto";
import { placeholderPhoto } from "@/lib/card-image";

interface Props {
  week: WeekMeta;
  /** Map of day number (as string) to completed. */
  days: Record<string, boolean>;
  nextDay: number | null;
}

export function FeaturedWeek({ week, days, nextDay }: Props) {
  const done = Object.values(days).filter(Boolean).length;
  const dark = shadeColor(week.accentColor, -38);
  const darker = shadeColor(week.accentColor, -62);

  const cta =
    done === 0
      ? { label: "Start Day 1 →", href: `/week/${week.id}?day=1` }
      : nextDay === null
      ? { label: "Review this week →", href: `/week/${week.id}` }
      : { label: `Continue with Day ${nextDay} →`, href: `/week/${week.id}?day=${nextDay}` };

  const status =
    done === 0
      ? `${week.totalDays} days · none read yet`
      : nextDay === null
      ? `All ${week.totalDays} days read ✓`
      : `${done} of ${week.totalDays} days read`;

  return (
    <div
      className="fw"
      style={{ background: `linear-gradient(135deg, ${dark} 0%, ${darker} 100%)` }}
    >
      <CardPhoto src={placeholderPhoto(`week-${week.id}`, 1400, 900)} scrim="strong" />
      <div className="fw-inner">
        <div className="fw-main">
          <span className="fw-kicker">This week · {week.subtitle}</span>
          <h2 className="fw-title">{week.title}</h2>
          <blockquote className="fw-verse">
            &ldquo;{week.heroVerse}&rdquo;
            <cite>{week.heroRef}</cite>
          </blockquote>
          <div className="fw-actions">
            <Link href={cta.href} className="fw-cta">{cta.label}</Link>
            <span className="fw-status">{status}</span>
          </div>
        </div>

        <div className="fw-path">
          <span className="fw-path-label">Your week, day by day</span>
          <ol>
            {week.themes.map((t, i) => {
              const n = i + 1;
              const isDone = !!days[String(n)];
              const isNext = nextDay === n;
              return (
                <li key={t.label} className={isDone ? "is-done" : isNext ? "is-next" : ""}>
                  <Link href={`/week/${week.id}?day=${n}`}>
                    <span className="fw-dot" aria-hidden="true">{isDone ? "✓" : ""}</span>
                    <span>
                      <span className="fw-day">
                        Day {n}{isNext ? (done === 0 ? " · Start here" : " · Up next") : ""}
                      </span>
                      <span className="fw-day-title">{t.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
