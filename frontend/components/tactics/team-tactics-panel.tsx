"use client";

import { RotateCcw } from "lucide-react";
import type { Catalogue, TacticsDraft, TeamTacticKey } from "@/types/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Slider, ToggleGroup, ToggleGroupItem } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function FormationSelect({
  catalogue,
  value,
  original,
  onChange,
  disabled,
}: {
  catalogue: Catalogue;
  value: string;
  original: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label id="formation-label" className="text-sm font-medium">
          Formation
        </label>
        {value !== original ? <ChangedMark from={original} /> : null}
      </div>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger aria-labelledby="formation-label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {catalogue.formations.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.name}
              {f.id === original ? "  · original" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted">Switching keeps all eleven players and reassigns slots by role.</p>
    </div>
  );
}

function ChangedMark({ from }: { from: string }) {
  return (
    <Badge variant="accent" title={`Original: ${from}`}>
      Changed · was {from}
    </Badge>
  );
}

export function TeamTacticsPanel({
  catalogue,
  draft,
  original,
  onChange,
  onReset,
  changed,
  errorFields,
  disabled,
}: {
  catalogue: Catalogue;
  draft: TacticsDraft;
  original: TacticsDraft;
  onChange: (key: TeamTacticKey, value: string) => void;
  onReset: () => void;
  changed: boolean;
  errorFields: Set<string>;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold uppercase tracking-wide">Team tactics</h3>
        <Button variant="ghost" size="sm" onClick={onReset} disabled={!changed || disabled}>
          <RotateCcw /> Reset
        </Button>
      </div>
      {catalogue.team_tactics.map((dim) => {
        const value = draft.team[dim.key];
        const options = dim.options.some((o) => o.value === value) ? dim.options : [...dim.options, { value, label: `Original ${value}`, description: "Exact original model value, preserved from the snapshot." }].sort((a, b) => Number(a.value) - Number(b.value));
        const idx = Math.max(0, options.findIndex((o) => o.value === value));
        const opt = options[idx];
        const origLabel = dim.options.find((o) => o.value === original.team[dim.key])?.label ?? original.team[dim.key];
        const isChanged = value !== original.team[dim.key];
        const id = `tactic-${dim.key}`;
        const hasError = errorFields.has(`team.${dim.key}`);
        return (
          <div key={dim.key} className={cn("space-y-2", hasError && "rounded-xl ring-1 ring-danger/60 p-2")}>
            <div className="flex items-center justify-between gap-2">
              <span id={id} className="text-sm font-medium">
                {dim.label}
              </span>
              <span className="flex items-center gap-2">
                {isChanged ? <ChangedMark from={origLabel} /> : null}
                {dim.control === "ordinal" ? <span className="text-sm font-semibold text-accent">{opt?.label}</span> : null}
              </span>
            </div>
            {dim.control === "toggle" ? (
              <ToggleGroup
                type="single"
                value={value}
                onValueChange={(v) => v && onChange(dim.key, v)}
                aria-labelledby={id}
                disabled={disabled}
              >
                {dim.options.map((o) => (
                  <ToggleGroupItem key={o.value} value={o.value}>
                    {o.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            ) : (
              <>
                <Slider
                  min={0}
                  max={options.length - 1}
                  step={1}
                  value={[idx]}
                  onValueChange={([i]) => onChange(dim.key, options[i ?? 0]!.value)}
                  aria-labelledby={id}
                  aria-valuetext={opt?.label}
                  disabled={disabled}
                />
                <div className="flex justify-between text-[11px] text-muted" aria-hidden>
                  {options.map((o) => (
                    <span key={o.value} className={cn(o.value === value && "text-fg")}>
                      {o.label}
                    </span>
                  ))}
                </div>
              </>
            )}
            {opt ? <p className="text-xs leading-relaxed text-muted">{opt.description}</p> : null}
          </div>
        );
      })}
      <p className="text-[11px] leading-relaxed text-subtle">
        Options are the backend catalogue values ({catalogue.version}). Sliders choose between discrete settings, not
        arbitrary numbers.
      </p>
    </div>
  );
}
