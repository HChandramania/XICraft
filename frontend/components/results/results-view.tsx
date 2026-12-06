"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { SimulationResult, Snapshot } from "@/types/api";
import { aiApi, simulationApi, snapshotsApi, IS_MOCK } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { draftStore, resultStore } from "@/lib/session-store";
import { AppShell } from "@/components/layout/app-shell";
import { MethodologyDialog } from "@/components/layout/methodology-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TabPanel } from "@/components/ui/card";
import { Alert, Skeleton } from "@/components/ui/feedback";
import { GroundedAdvisoryCard } from "@/components/ai/grounded-advisory-card";
import { explanationTarget } from "@/lib/api/advisory";
import { AIAdvisoryCard } from "@/components/ai/advisory-card";
import { OutcomeComparison } from "./outcome-comparison";
import { HypotheticalTimeline, MetricGrid, ScorelineDistribution, SensitivityPanel, TacticalEffects } from "./result-panels";
import { EngineProvenance } from "./engine-details";
import { resultIsStale, simulationStore } from "@/lib/simulation-store";

export function ResultsView({ resultId }: { resultId: string }) {
  if (!IS_MOCK) return <CoreResultsView resultId={resultId} />;
  return <MockResultsView resultId={resultId} />;
}

function CoreResultsView({ resultId }: { resultId: string }) {
  const q = useQuery(async () => simulationStore.get(resultId), [resultId]);
  if (q.status === "loading") return <AppShell crumbs={[{ label: "Results" }]}><div className="pt-4" aria-busy="true" aria-label="Loading results"><Skeleton className="h-96 rounded-3xl" /></div></AppShell>;
  if (q.status === "error") return <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Results" }]}><div className="mx-auto max-w-xl py-16"><Alert tone="warn" title="Comparison unavailable" action={<Button asChild variant="white"><Link href="/">Choose a checkpoint</Link></Button>}>{q.error.message} No simulation is run automatically and no mock result is substituted.</Alert></div></AppShell>;
  return <ResultsBody key={q.data.id} result={q.data} snapshot={q.data.core!.session} />;
}

function MockResultsView({ resultId }: { resultId: string }) {
  const q = useQuery<SimulationResult>(async () => resultStore.get(resultId) ?? (await simulationApi.get(resultId)), [resultId]);
  const snapId = q.data?.snapshot_id;
  const snap = useQuery<Snapshot | null>(async () => (snapId ? snapshotsApi.get(snapId).catch(() => null) : null), [snapId]);

  if (q.status === "loading")
    return (
      <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Match Centre", href: "/" }, { label: "Results" }]}>
        <div className="grid gap-4 pt-4 lg:grid-cols-3" aria-busy="true" aria-label="Loading results">
          <Skeleton className="h-96 rounded-3xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </AppShell>
    );

  if (q.status === "error")
    return (
      <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Match Centre", href: "/" }, { label: "Results" }]}>
        <div className="mx-auto max-w-xl py-16">
          <Alert
            tone={q.error.status === 404 ? "warn" : "danger"}
            title={q.error.status === 404 ? "This result is no longer available" : "Results couldn't be loaded"}
            action={
              <>
                {q.error.status !== 404 ? (
                  <Button size="sm" variant="white" onClick={() => q.retry()}>
                    Try again
                  </Button>
                ) : null}
                <Button size="sm" variant="outline" asChild>
                  <Link href="/">Back to Match Centre</Link>
                </Button>
              </>
            }
          >
            {q.error.message} Simulation results aren&apos;t stored permanently; run the simulation again from the sandbox.
          </Alert>
        </div>
      </AppShell>
    );

  return <ResultsBody result={q.data} snapshot={snap.data ?? null} />;
}

export function ResultsBody({ result, snapshot }: { result: SimulationResult; snapshot: Snapshot | null }) {
  const router = useRouter();
  const sandboxHref = `/sandbox/${encodeURIComponent(result.snapshot_id)}`;
  const mine = snapshot ? snapshot[snapshot.controlled_side].name : "Your team";
  const stale = !!result.core && resultIsStale(result, result.core.session, draftStore.get(result.snapshot_id, result.core.session) ?? result.core.session.original_tactics);
  const comparisons = result.core ? simulationStore.list(result.snapshot_id) : [];

  const resetToOriginal = () => {
    draftStore.clear(result.snapshot_id);
    router.push(sandboxHref);
  };

  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="primary">
        <Link href={sandboxHref}>
          <SlidersHorizontal /> Refine &amp; rerun
        </Link>
      </Button>
      <Button variant="outline" onClick={resetToOriginal}>
        <RotateCcw /> Reset to original
      </Button>
      <Button asChild variant="ghost">
        <Link href="/">
          <Home /> Match Centre
        </Link>
      </Button>
    </div>
  );

  return (
    <AppShell
      back={{ href: sandboxHref, label: "Back to sandbox" }}
      crumbs={[
        { label: "Match Centre", href: "/" },
        ...(snapshot ? [{ label: `${snapshot.home.short_name} v ${snapshot.away.short_name}`, href: `/matches/${encodeURIComponent(snapshot.match_id)}` }] : []),
        { label: "Sandbox", href: sandboxHref },
        { label: "Results" },
      ]}
    >
      <div className="space-y-5 pt-4">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="warn">Hypothetical</Badge>
              <Badge variant="outline">Uncalibrated model</Badge>
              {snapshot?.is_synthetic ? <Badge variant="info">Synthetic demo</Badge> : null}
            </div>
            <h1 className="mt-3 font-display text-4xl font-bold uppercase leading-none tracking-wide sm:text-5xl">Simulation results</h1>
            <p className="mt-2 text-sm text-muted">
              {mine} · from {snapshot ? `${snapshot.checkpoint.minute}′ at ${snapshot.checkpoint.score.home}–${snapshot.checkpoint.score.away}` : "the frozen checkpoint"} ·{" "}
              {result.run_count.toLocaleString()} runs · {result.model_version}
            </p>
          </div>
          {actions}
        </header>

        {stale ? <Alert tone="warn" title="Earlier tactical configuration">This completed comparison belongs to its submitted tactics, not your current draft. Refine and run explicitly to compare the edited configuration; the earlier result remains unchanged.</Alert> : null}
        {comparisons.length > 1 ? <div className="glass rounded-3xl p-4"><p className="mb-2 text-xs text-muted">Completed comparisons for this same checkpoint and team (browser session only)</p><div className="flex flex-wrap gap-2">{comparisons.map((r, i) => <Button asChild key={r.id} variant={r.id === result.id ? "white" : "outline"} size="sm"><Link href={`/results/${encodeURIComponent(r.id)}`}>Comparison {i + 1} · {r.core!.wire.alternative_plan.formation} · {r.run_count} runs</Link></Button>)}</div></div> : null}
        {result.core && !result.core.simulation_id ? <Alert tone="warn" title="Explanation reference unavailable">The numerical comparison completed, but its server reference header was not exposed. Future AI explanation cannot use this result. Check the configured CORS origin; do not resubmit just to reconstruct evidence.</Alert> : null}
        {result.core?.wire.source_type === "historical" ? <Alert tone="neutral" title="Local replay — actual result unavailable">This is a simulated continuation of the frozen checkpoint. Actual historical reveal has no supported backend contract, and public replay packaging remains unapproved. No real future outcome is included.</Alert> : null}

        <div className="grid gap-5 lg:grid-cols-3">
          <TabPanel label="Outcome comparison" aside={<span className="text-[11px] text-bg/60">Baseline vs your tactics</span>} className="lg:col-span-2" bodyClassName="p-5 sm:p-6">
            <OutcomeComparison result={result} />
          </TabPanel>
          <TabPanel label="How robust is this?" tone="dark" bodyClassName="p-5">
            <SensitivityPanel result={result} />
          </TabPanel>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <MetricGrid result={result} />
            <ScorelineDistribution result={result} snapshot={snapshot} />
          </div>
          <div className="glass rounded-3xl p-5">
            {result.core ? result.core.simulation_id ? <GroundedAdvisoryCard target={explanationTarget(result)} stale={stale} scope="Explanation of this completed baseline and alternative comparison, using trusted server evidence." /> : <Alert title="Explanation unavailable" tone="warn">The server simulation reference is missing. Numerical results remain available.</Alert> : <AIAdvisoryCard
              title="AI explanation"
              description="Read-only explanation grounded in this completed simulation and its rule ledger."
              actionLabel="Explain this result"
              request={() => aiApi.explanation(result.id)}
            />}
          </div>
        </div>

        {result.core ? <EngineProvenance result={result} /> : null}

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <TacticalEffects result={result} />
          </div>
          <HypotheticalTimeline result={result} snapshot={snapshot} startMinute={snapshot?.checkpoint.minute ?? null} />
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-border bg-panel/60 p-5 sm:flex-row sm:items-center">
          <p className="max-w-2xl text-xs leading-relaxed text-muted">
            These are modelled outcomes from an uncalibrated engine, not predictions of the real match. All numbers on this
            page come directly from the backend result. Your original snapshot and the opposition&apos;s tactics were not
            changed.
          </p>
          <div className="flex gap-2">
            <MethodologyDialog />
            <Button asChild variant="outline" size="sm">
              <Link href={sandboxHref}>
                <ArrowLeft /> Refine tactics
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
