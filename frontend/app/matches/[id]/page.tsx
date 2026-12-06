import { MatchOverview } from "@/components/matches/match-overview";

export default async function MatchPage({ params }: PageProps<"/matches/[id]">) {
  const { id } = await params;
  return <MatchOverview id={decodeURIComponent(id)} />;
}
