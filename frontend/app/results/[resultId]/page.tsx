import { ResultsView } from "@/components/results/results-view";

export default async function ResultsPage({ params }: PageProps<"/results/[resultId]">) {
  const { resultId } = await params;
  return <ResultsView resultId={decodeURIComponent(resultId)} />;
}
