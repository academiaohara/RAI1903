import type { Metadata } from "next";
import { FootballHeadsGame } from "@/components/football-heads/FootballHeadsGame";
import { parsePreviewDivision } from "@/lib/football-heads/division-preview";

export const metadata: Metadata = {
  title: "RAI Heads · Primera Federación | RAI1903",
  description: "Una demo de fútbol arcade: elige tu cabeza, supera los obstáculos y lucha por el ascenso.",
};

export default async function FootballHeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const previewDivision = parsePreviewDivision(params.prueba);
  return <FootballHeadsGame key={previewDivision ?? "career"} previewDivision={previewDivision} />;
}
