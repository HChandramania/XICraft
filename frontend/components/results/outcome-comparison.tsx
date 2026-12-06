"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SimulationResult } from "@/types/api";
import { pct, pp, cn } from "@/lib/utils";
import { AnimatedNumber, percentFormat } from "@/components/ui/animated-number";

const COLORS = { win: "var(--color-win)", draw: "var(--color-draw)", loss: "var(--color-loss)" };

/** Win/draw/loss comparison. Every value shown comes straight from the backend result. */
export function OutcomeComparison({ result }: { result: SimulationResult }) {
  const b = result.baseline.probabilities;
  const a = result.alternative.probabilities;
  const data = [
    { name: "Original tactics", win: b.win * 100, draw: b.draw * 100, loss: b.loss * 100 },
    { name: "Your tactics", win: a.win * 100, draw: a.draw * 100, loss: a.loss * 100 },
  ];
  const d = result.delta_pp.win;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Headline label="Baseline win probability" value={b.win} digits={result.core ? 1 : 0} />
        <Headline label="Your win probability" value={a.win} from={b.win} accent digits={result.core ? 1 : 0} />
        <div
          className={cn(
            "inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm font-semibold tabular sm:self-end",
            d > 0 ? "bg-accent text-accent-fg" : d < 0 ? "bg-loss/15 text-loss" : "bg-white/10 text-fg",
          )}
        >
          <span aria-hidden>{d > 0 ? "▲" : d < 0 ? "▼" : "■"}</span>
          {pp(d)} win
          <span className="sr-only">{d > 0 ? "increase" : d < 0 ? "decrease" : "no change"} in percentage points</span>
        </div>
      </div>

      <figure>
        <div className="h-[150px] w-full" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barCategoryGap={14}>
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis type="category" dataKey="name" width={112} tickLine={false} axisLine={false} tick={{ fill: "#cbd5e1", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={{ background: "#171c26", border: "1px solid #252b36", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "#f1f5f9" }}
                formatter={(v, n) => [`${Number(v).toFixed(1)}%`, String(n).charAt(0).toUpperCase() + String(n).slice(1)]}
              />
              {(["win", "draw", "loss"] as const).map((k, i) => (
                <Bar key={k} dataKey={k} stackId="o" fill={COLORS[k]} radius={i === 0 ? [8, 0, 0, 8] : i === 2 ? [0, 8, 8, 0] : 0} isAnimationActive={false}>
                  <LabelList
                    dataKey={k}
                    position="center"
                    formatter={(v) => (Number(v) >= 8 ? `${Math.round(Number(v))}%` : "")}
                    style={{ fill: k === "win" ? "#0b1200" : "#f8fafc", fontSize: 12, fontWeight: 600 }}
                  />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <figcaption className="mt-3 flex flex-wrap items-center gap-4 text-xs text-fg/80">
          <Legend color="bg-win" label="Win" />
          <Legend color="bg-draw" label="Draw" />
          <Legend color="bg-loss" label="Loss" />
          <span className="text-muted">from your team&apos;s perspective</span>
        </figcaption>
        {/* Accessible equivalent of the chart */}
        <div className="sr-only">
        <table>
          <caption>Outcome probabilities, original versus your tactics</caption>
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Win</th>
              <th>Draw</th>
              <th>Loss</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Original tactics</td>
              <td>{pct(b.win, 1)}</td>
              <td>{pct(b.draw, 1)}</td>
              <td>{pct(b.loss, 1)}</td>
            </tr>
            <tr>
              <td>Your tactics</td>
              <td>{pct(a.win, 1)}</td>
              <td>{pct(a.draw, 1)}</td>
              <td>{pct(a.loss, 1)}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </figure>

      <dl className="grid grid-cols-3 gap-2 text-center">
        {(["win", "draw", "loss"] as const).map((k) => (
          <div key={k} className="rounded-2xl border border-border bg-bg/40 px-2 py-3">
            <dt className="text-[11px] capitalize text-muted">{k} change</dt>
            <dd className="mt-1 font-display text-xl font-bold tabular">{pp(result.delta_pp[k])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Headline({ label, value, from, accent, digits = 0 }: { label: string; value: number; from?: number; accent?: boolean; digits?: number }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("font-display text-6xl font-extrabold leading-none tabular", accent && "text-accent")}>
        <AnimatedNumber value={value} from={from} format={percentFormat(digits)} />
      </p>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", color)} aria-hidden /> {label}
    </span>
  );
}
