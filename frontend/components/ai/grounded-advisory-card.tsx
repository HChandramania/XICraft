"use client";

import { useEffect, useRef, useState } from "react";
import type { Advisory, AdvisoryTarget } from "@/types/advisory";
import { advisoryApi } from "@/lib/api/advisory";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@/hooks/use-query";

function AdvisoryAvailability() {
  // This configuration endpoint never invokes Groq. Analysis stays manual.
  const status = useQuery((signal) => advisoryApi.status(signal), []);
  if (status.status === "loading") return <p className="text-xs text-muted">Checking advisory configuration…</p>;
  if (status.status === "error") return <p className="text-xs text-muted">Configuration status unavailable. You can still request analysis.</p>;
  return <details className="text-xs text-muted"><summary>Advisory configuration: {status.data.availability.replaceAll("_", " ")}</summary><p>Configuration does not establish provider health or tactical quality. Deterministic summaries remain available.</p><ul>{status.data.restrictions.map((s, i) => <li key={i}>{s}</li>)}</ul></details>;
}

export function GroundedAnalysisBody({ analysis }: { analysis: Advisory }) {
  const m = analysis.metadata;
  return <div className="space-y-4">
    <Badge variant={m.response_source === "groq" ? "accent" : "outline"}>{m.response_source === "groq" ? "Groq · AI-selected analysis" : "Deterministic model summary"}</Badge>
    <p className="font-medium">{analysis.headline}</p>
    {m.fallback_used ? <p className="text-xs text-muted">Fallback: {m.fallback_reason?.replaceAll("_", " ")}</p> : null}
    {analysis.sections.map((s) => <section key={s.section} className="space-y-2"><h4 className="text-xs font-semibold uppercase text-muted">{s.section.replaceAll("_", " ")}</h4>
      <ul className="space-y-3 text-sm">{s.items.map((e) => <li key={e.evidence_id}><p>{e.text}</p><details className="text-xs text-muted"><summary>{e.evidence_id} · {e.category} · {e.team}</summary><p>{e.source_fields.join(", ")}</p>{e.provenance.map((p, i) => <p key={i}>{p.field}: {p.category} · {p.source_ref}{p.method ? ` · ${p.method}` : ""}</p>)}</details></li>)}</ul>
    </section>)}
    <ul className="space-y-1 text-xs text-muted">{m.limitations.map((s, i) => <li key={i}>{s}</li>)}</ul>
    <details className="break-all text-xs text-muted"><summary>Analysis identity and provenance</summary><p>Model: {m.model_identifier ?? "deterministic"} · {m.cached ? "cached" : "uncached"}</p><p>Snapshot: {m.snapshot_id} · Team: {m.controlled_team_id}</p><p>Simulation: {m.simulation_id ?? "not applicable"}</p><p>Evidence: {m.evidence_hash}</p><p>Prompt: {m.prompt_version} · Generated: {m.generated_at_utc}</p></details>
  </div>;
}

export function GroundedAdvisoryCard(props: { target: AdvisoryTarget; stale?: boolean; scope: string }) {
  return <AdvisorySession key={props.target.key} {...props} />;
}
function AdvisorySession({ target, stale = false, scope }: { target: AdvisoryTarget; stale?: boolean; scope: string }) {
  const [analysis, setAnalysis] = useState<Advisory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => { controller.current?.abort(); }, []);
  useEffect(() => { if (stale) controller.current?.abort(); }, [stale]);
  async function run() {
    if (stale || controller.current) return;
    const c = new AbortController(); controller.current = c; setLoading(true); setError(null);
    try { const value = await advisoryApi.analyze(target, c.signal); if (!c.signal.aborted) setAnalysis(value); }
    catch (e) { if (!c.signal.aborted) setError(e instanceof ApiError ? e.message : "Analysis unavailable. Retry when ready."); }
    finally { if (controller.current === c) { controller.current = null; setLoading(false); } }
  }
  return <section className="space-y-4" aria-label={target.analysis_type === "diagnosis" ? "AI briefing" : "AI explanation"}>
    <h3 className="font-display text-lg font-semibold uppercase">{target.analysis_type === "diagnosis" ? "AI briefing" : "AI explanation"}</h3>
    <p className="text-xs text-muted">{scope}</p>
    <AdvisoryAvailability />
    {stale ? <Alert title="Earlier tactical configuration" tone="warn">Advice belongs to this completed result. New explanation requests are disabled while your draft differs.</Alert> : null}
    {error ? <Alert title="Analysis unavailable" tone="warn">{error} Editing and simulation remain available.</Alert> : null}
    {analysis ? <GroundedAnalysisBody analysis={analysis} /> : null}
    <Button variant="white" className="w-full" disabled={loading || stale} onClick={run} aria-busy={loading}>{loading ? "Analysis loading…" : analysis || error ? "Retry analysis" : target.analysis_type === "diagnosis" ? "Diagnose checkpoint" : "Explain this result"}</Button>
    <p className="text-[11px] text-subtle">Read-only advisory. Every tactical change is manual. Simulated associations are uncertain and do not establish real-world causality.</p>
  </section>;
}
