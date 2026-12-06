"use client";

import { useState } from "react";
import { Bot, Eye, Lightbulb, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import type { AIAnalysis, AIStatus } from "@/types/api";
import { aiApi, ApiError } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/feedback";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/primitives";
import { Tooltip } from "@/components/ui/tooltip";

export function AISourceBadge() {
  return (
    <Tooltip content="Fictional local mock content. No Groq request or verified AI output.">
      <Badge variant="outline" tabIndex={0}>
        <Bot /> Standalone mock summary
      </Badge>
    </Tooltip>
  );
}

function Section({ icon: Icon, title, items }: { icon: typeof Eye; title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
        <Icon className="size-3.5" aria-hidden /> {title}
      </p>
      <ul className="space-y-1.5 text-sm leading-relaxed text-fg/85">
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

export function AnalysisBody({ analysis }: { analysis: AIAnalysis }) {
  return (
    <div className="space-y-4">
      <Section icon={Eye} title="Observations" items={analysis.observations} />
      <Section icon={Lightbulb} title="Considerations" items={analysis.considerations} />
      <Section icon={TriangleAlert} title="Risks & assumptions" items={analysis.risks} />
      <Accordion type="single" collapsible>
        <AccordionItem value="evidence" className="border-b-0">
          <AccordionTrigger className="py-2 text-xs text-muted">Evidence, gaps & assumptions</AccordionTrigger>
          <AccordionContent className="space-y-3 text-xs">
            {analysis.evidence.length ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {analysis.evidence.map((e) => (
                  <div key={e.label} className="contents">
                    <dt className="text-muted">{e.label}</dt>
                    <dd className="text-fg/85">{e.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {analysis.missing_evidence.length ? (
              <p>
                <span className="text-muted">Missing evidence: </span>
                {analysis.missing_evidence.join(" · ")}
              </p>
            ) : null}
            {analysis.assumptions.length ? (
              <p>
                <span className="text-muted">Assumptions: </span>
                {analysis.assumptions.join(" · ")}
              </p>
            ) : null}
            <p className="text-subtle">Generated {new Date(analysis.generated_at).toLocaleTimeString()}</p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

/**
 * Read-only AI advisory card. Analysis runs only on an explicit request —
 * never on draft edits — and its failure never blocks editing or simulation.
 * There is deliberately no prompt input and no "apply" action.
 */
export function AIAdvisoryCard({
  title,
  description,
  actionLabel,
  request,
}: {
  title: string;
  description: string;
  actionLabel: string;
  request: () => Promise<AIAnalysis>;
}) {
  const status = useQuery<AIStatus>(() => aiApi.status(), []);
  const [state, setState] = useState<
    { kind: "idle" } | { kind: "loading" } | { kind: "done"; analysis: AIAnalysis } | { kind: "error"; error: ApiError }
  >({ kind: "idle" });

  const run = async () => {
    setState({ kind: "loading" });
    try {
      setState({ kind: "done", analysis: await request() });
    } catch (e) {
      setState({ kind: "error", error: e instanceof ApiError ? e : new ApiError(0, "unknown", String(e)) });
    }
  };

  return (
    <section className="space-y-4" aria-labelledby={`ai-${title}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={`ai-${title}`} className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
            <Sparkles className="size-4 text-accent" aria-hidden /> {title}
          </h3>
          <p className="mt-1 text-xs text-muted">{description}</p>
        </div>
        {state.kind === "done" ? <AISourceBadge /> : null}
      </div>

      {status.status === "success" && !status.data.provider_available ? (
        <p className="rounded-xl border border-border bg-bg/40 px-3 py-2 text-[11px] leading-relaxed text-muted">{status.data.message}</p>
      ) : null}

      {state.kind === "idle" ? (
        <Button variant="white" className="w-full" onClick={run}>
          <Sparkles /> {actionLabel}
        </Button>
      ) : state.kind === "loading" ? (
        <div className="space-y-3" aria-label="Analysis loading" aria-busy="true">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-14" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-14" />
        </div>
      ) : state.kind === "error" ? (
        <Alert
          tone="warn"
          title="Analysis unavailable"
          action={
            <Button size="sm" variant="outline" onClick={run}>
              <RefreshCw /> Retry
            </Button>
          }
        >
          {state.error.message} You can keep editing and simulating — analysis is optional.
        </Alert>
      ) : (
        <>
          <AnalysisBody analysis={state.analysis} />
          <Button variant="ghost" size="sm" onClick={run}>
            <RefreshCw /> Re-run analysis
          </Button>
        </>
      )}
      <p className="text-[11px] leading-relaxed text-subtle">
        Advisory only. AI never changes your formation, assignments or instructions — every tactical change is yours.
      </p>
    </section>
  );
}
