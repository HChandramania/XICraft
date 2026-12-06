"use client";

import type { SimulationResult } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/primitives";
import { ChangesList } from "@/components/tactics/sandbox-panels";
import { pp } from "@/lib/utils";

const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toPrecision(6)}`;

export function EngineSensitivity({ result }: { result: SimulationResult }) {
  const w = result.core!.wire;
  return <div className="space-y-4 text-xs">
    <p className="text-sm font-medium">{w.sensitivity.outcomes.win.classification}</p>
    <p>Analytical win delta: <strong>{pp(w.sensitivity.nominal_delta_pp.win, 3)}</strong>. Sampled win delta: <strong>{pp(w.probability_delta_pp.win, 3)}</strong>.</p>
    {(["win", "draw", "loss"] as const).map((key) => {
      const s = w.sensitivity.outcomes[key];
      const mc = w.paired_delta_mc_se_pp[key];
      return <div key={key} className="rounded-xl border border-border p-3">
        <p className="capitalize font-medium">{key}: {pp(s.range_pp[0], 3)} to {pp(s.range_pp[1], 3)}</p>
        <p className="mt-1 text-muted">{s.classification} · crosses zero: {s.crosses_zero ? "yes" : "no"} · direction stable: {s.direction_stable ? "yes" : "no"}</p>
        <p className="mt-1 text-muted">Paired Monte Carlo standard error of delta: {mc === null ? "unavailable for this run count" : `${mc.toPrecision(4)} pp`}.</p>
        <p className="mt-1 text-muted">Probability Monte Carlo standard error: baseline {w.baseline.probability_mc_se[key] === null ? "unavailable" : `${(w.baseline.probability_mc_se[key]! * 100).toPrecision(4)} pp`}, alternative {w.alternative.probability_mc_se[key] === null ? "unavailable" : `${(w.alternative.probability_mc_se[key]! * 100).toPrecision(4)} pp`}.</p>
      </div>;
    })}
    <p className="text-muted">{w.sensitivity.tested_configurations} server-tested coefficient configurations. This measures model-assumption sensitivity, not calibrated confidence. Monte Carlo standard error measures sampling only.</p>
    <ul className="space-y-1 text-muted">{[...w.sensitivity.evidence_warnings, ...w.sensitivity.assumptions].map((text, i) => <li key={i}>{text}</li>)}</ul>
  </div>;
}

export function EngineLedger({ result }: { result: SimulationResult }) {
  const w = result.core!.wire;
  const name = (id: string) => id === w.context.controlled_team_id ? "Your team" : "Opposition";
  return <Card>
    <CardHeader><CardTitle>Why it changed</CardTitle><p className="text-xs text-muted">Server-authored rule ledger. Signed model terms are not percentage changes or observed tactical facts.</p></CardHeader>
    <CardContent>
      <Accordion type="multiple" defaultValue={["changes"]}>
        <AccordionItem value="changes"><AccordionTrigger>What you changed <Badge>{result.changes.length}</Badge></AccordionTrigger><AccordionContent><ChangesList changes={result.changes} /></AccordionContent></AccordionItem>
        {w.rule_ledger.map((entry, i) => <AccordionItem key={i} value={`rule-${i}`}>
          <AccordionTrigger>{entry.rule_id} · {name(entry.team_id)} · {entry.variable} · {signed(entry.contribution)}</AccordionTrigger>
          <AccordionContent className="space-y-2 text-xs">
            <p>{entry.explanation}</p>
            <p>Baseline term {signed(entry.baseline_term)} → alternative term {signed(entry.alternative_term)}; signed contribution {signed(entry.contribution)} ({entry.variable}).</p>
            <p className="text-muted">{entry.status}</p><p className="break-all text-muted">{entry.triggering_conditions}</p>
          </AccordionContent>
        </AccordionItem>)}
      </Accordion>
      {!w.rule_ledger.length ? <p className="mt-3 text-xs text-muted">No rule contributions returned.</p> : null}
      <p className="mt-3 text-xs text-muted">Log-rate and logit-quality contributions use different units; never add them together or treat them as calibrated effects.</p>
    </CardContent>
  </Card>;
}

export function EngineProvenance({ result }: { result: SimulationResult }) {
  const core = result.core!; const w = core.wire;
  return <Card><CardHeader><CardTitle>Methodology and reproducibility</CardTitle></CardHeader><CardContent className="space-y-3 text-xs">
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 break-all">
      {Object.entries({ "Backend snapshot": w.snapshot_id, "Controlled team": w.context.controlled_team_id, "Completed simulation reference": core.simulation_id ?? "Not exposed by response; later explanation unavailable", "Model": w.model_version, "Kernel": w.metadata.kernel_version, "Seed": String(w.seed), "Runs": String(w.runs), "RNG": w.metadata.rng, "Python": w.metadata.python_version, "Regulation policy": w.metadata.regulation_policy, "Source content hash": core.session.core?.content_hash ?? "Authored demo; no provider registry hash", "Simulation snapshot hash": w.snapshot_hash, "Numerical projection hash": w.metadata.numerical_snapshot_hash, "Configuration hash": w.metadata.config_hash, "Coefficient hash": w.metadata.coefficient_hash, "Implementation hash": w.metadata.implementation_hash, "Adapter hash": w.metadata.adapter_hash }).map(([key, value]) => <div key={key} className="contents"><dt className="text-muted">{key}</dt><dd>{value}</dd></div>)}
    </dl>
    <p className="text-muted">Source content and simulation hashes use different text serialization. This comparison is retained in this browser session only. Server explanation references can expire, be evicted or disappear on restart.</p>
    <p className="text-muted">Baseline = simulated continuation of original tactics. Alternative = simulated continuation of this submitted plan. Neither is the actual future result. The timeline uses alternative representative run 0 without selection.</p>
    <Accordion type="multiple"><AccordionItem value="assumptions"><AccordionTrigger>Provenance, missing evidence and limitations</AccordionTrigger><AccordionContent><ul className="space-y-2">{[w.data_quality, ...w.missing_data, ...w.assumptions, ...w.limitations].map((v, i) => <li key={i}>{v}</li>)}</ul><pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(w.provenance, null, 2)}</pre></AccordionContent></AccordionItem>
      <AccordionItem value="config"><AccordionTrigger>Server model configuration and sensitivity cases</AccordionTrigger><AccordionContent><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify({ configuration: w.metadata.config, coefficients: w.metadata.coefficients, sensitivity: w.sensitivity }, null, 2)}</pre></AccordionContent></AccordionItem></Accordion>
  </CardContent></Card>;
}
