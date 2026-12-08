// app/week/[id]/day/[day]/page.tsx — a shareable link to one day of a week
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { WEEKS_META } from "@/lib/weeks";
import { getWeekContent } from "@/lib/content/registry";
import { DayReader } from "../../DayReader";

export const revalidate = 86400;

type P = { params: Promise<{ id: string; day: string }> };

export async function generateStaticParams() {
  return WEEKS_META.flatMap(w =>
    Array.from({ length: w.totalDays }, (_, i) => ({ id: String(w.id), day: String(i + 1) }))
  );
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id, day } = await params;
  const meta = WEEKS_META.find(w => w.id === Number(id));
  const d = getWeekContent(Number(id))?.find(x => x.num === Number(day));
  if (!meta || !d) return {};
  const title = `${d.title} · ${meta.title} · Walking With God`;
  const description = `Day ${d.num} of ${meta.title}. ${meta.heroVerse}`;
  return {
    title,
    description,
    alternates: { canonical: `/week/${meta.id}/day/${d.num}` },
    openGraph: { title, description },
  };
}

export default async function DayPage({ params }: P) {
  const { id, day } = await params;
  const meta = WEEKS_META.find(w => w.id === Number(id));
  const days = getWeekContent(Number(id));
  if (!meta || !days || !days.some(d => d.num === Number(day))) notFound();
  return (
    <ViewTransition>
      <DayReader meta={meta} days={days} initialDay={Number(day)} />
    </ViewTransition>
  );
}
