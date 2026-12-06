"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { ArrowLeftRight, Maximize2, Minimize2, TriangleAlert, X } from "lucide-react";
import type { Catalogue, Formation, LineupPlayer, TacticsDraft } from "@/types/api";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formationById } from "@/lib/tactics";
import { cn } from "@/lib/utils";

/* Pitch markings: horizontal (desktop, attacking right) and vertical (mobile, attacking up). */
export function PitchLines({ vertical }: { vertical?: boolean }) {
  const line = { stroke: "rgba(255,255,255,0.28)", strokeWidth: 0.35, fill: "none" };
  const inner = (
    <>
      <rect x="1" y="1" width="103" height="66" {...line} />
      <line x1="52.5" y1="1" x2="52.5" y2="67" {...line} />
      <circle cx="52.5" cy="34" r="9.15" {...line} />
      <circle cx="52.5" cy="34" r="0.5" fill="rgba(255,255,255,0.4)" />
      <rect x="1" y="13.85" width="16.5" height="40.3" {...line} />
      <rect x="1" y="24.85" width="5.5" height="18.3" {...line} />
      <rect x="87.5" y="13.85" width="16.5" height="40.3" {...line} />
      <rect x="98.5" y="24.85" width="5.5" height="18.3" {...line} />
      <path d="M17.5 26.7 A9.15 9.15 0 0 1 17.5 41.3" {...line} />
      <path d="M87.5 26.7 A9.15 9.15 0 0 0 87.5 41.3" {...line} />
      <rect x="-0.8" y="30.34" width="1.8" height="7.32" {...line} />
      <rect x="104" y="30.34" width="1.8" height="7.32" {...line} />
    </>
  );
  const stripes = Array.from({ length: 10 }, (_, i) => (
    <rect key={i} x={i * 10.5} y="0" width="10.5" height="68" fill={i % 2 ? "rgba(255,255,255,0.025)" : "transparent"} />
  ));
  return (
    <svg
      viewBox={vertical ? "0 0 68 105" : "0 0 105 68"}
      className="absolute inset-0 size-full"
      preserveAspectRatio="none"
      aria-hidden
    >
      <g transform={vertical ? "translate(68 0) rotate(90)" : undefined}>
        {stripes}
        {inner}
      </g>
    </svg>
  );
}

export interface PitchProps {
  catalogue: Catalogue;
  formation: Formation;
  draft: TacticsDraft;
  /** The snapshot's original tactics, for the "Original" view. */
  original?: TacticsDraft;
  squad: LineupPlayer[];
  selectedSlot: string | null;
  changedPlayers: Set<string>;
  errorSlots: Set<string>;
  warningSlots: Set<string>;
  onSelect: (slotId: string | null) => void;
  onSwap: (a: string, b: string) => void;
  onInstruction: (playerId: string, key: string, value: string) => void;
  disabled?: boolean;
}

/* Marker position on each orientation. Slot x is width (0–100), y is length towards the opponent's goal. */
const hPos = (x: number, y: number) => ({ left: 4 + y * 0.92, top: 4 + x * 0.92 });
const vPos = (x: number, y: number) => ({ left: 4 + x * 0.92, top: 96 - y * 0.92 });
function markerStyle(x: number, y: number): React.CSSProperties {
  const h = hPos(x, y);
  const v = vPos(x, y);
  return {
    "--h-left": `${h.left}%`,
    "--h-top": `${h.top}%`,
    "--v-left": `${v.left}%`,
    "--v-top": `${v.top}%`,
  } as React.CSSProperties;
}

/**
 * Direction hints for changed player instructions, in slot units (dx across, dy forward).
 * Purely illustrative: they show intent, not modelled movement.
 */
function instructionVector(key: string, value: string, slotX: number): [number, number] {
  const inward = slotX < 50 ? 1 : slotX > 50 ? -1 : 0;
  switch (`${key}:${value}`) {
    case "action:support_attack":
      return [0, 9];
    case "action:get_forward":
      return [0, 14];
    case "action:stay_wide":
      return [-inward * 10, 0];
    case "action:move_inside":
      return [inward * 10, 0];
    case "forward_runs:often":
      return [0, 14];
    case "forward_runs:sometimes":
      return [0, 9];
    case "forward_runs:rarely":
      return [0, -6];
    case "support:overlap":
      return [0, 16];
    case "support:stay_back":
      return [0, -7];
    case "movement:in_behind":
      return [0, 12];
    case "movement:hold_up":
      return [0, -6];
    case "movement:roam":
      return [inward * 8, 5];
    case "positioning:cut_inside":
      return [inward * 14, 6];
    case "defending:step_up":
      return [0, 8];
    default:
      return [0, 0];
  }
}

interface Arrow {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

function instructionArrows(catalogue: Catalogue, formation: Formation, draft: TacticsDraft): Arrow[] {
  const out: Arrow[] = [];
  for (const slot of formation.slots) {
    const pid = draft.assignments[slot.id];
    if (!pid) continue;
    const values = draft.player_instructions[pid] ?? {};
    let dx = 0;
    let dy = 0;
    for (const def of catalogue.player_instructions[slot.role] ?? []) {
      const v = values[def.key];
      if (!v || v === def.default) continue;
      const [a, b] = instructionVector(def.key, v, slot.x);
      dx += a;
      dy += b;
    }
    if (dx || dy) out.push({ id: slot.id, x: slot.x, y: slot.y, dx, dy });
  }
  return out;
}

function ArrowLayer({ arrows, vertical }: { arrows: Arrow[]; vertical?: boolean }) {
  // The viewBox matches the pitch's aspect ratio so arrowheads are not stretched.
  const [w, h] = vertical ? [68, 105] : [105, 68];
  const pos = vertical ? vPos : hPos;
  const pt = (x: number, y: number) => {
    const p = pos(Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
    return [(p.left / 100) * w, (p.top / 100) * h];
  };
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <marker id={`arrowhead-${vertical ? "v" : "h"}`} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0 L6 3 L0 6 z" fill="var(--color-accent)" />
        </marker>
      </defs>
      {arrows.map((a) => {
        const [x1, y1] = pt(a.x, a.y);
        const [x2, y2] = pt(a.x + a.dx, a.y + a.dy);
        // Start just outside the marker so the line doesn't sit under the shirt number.
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const off = Math.min(3.2, len * 0.4);
        return (
          <line
            key={a.id}
            x1={x1 + ((x2 - x1) / len) * off}
            y1={y1 + ((y2 - y1) / len) * off}
            x2={x2}
            y2={y2}
            stroke="var(--color-accent)"
            strokeWidth="0.55"
            strokeDasharray="1.4 0.9"
            strokeLinecap="round"
            markerEnd={`url(#arrowhead-${vertical ? "v" : "h"})`}
            className="opacity-90"
          />
        );
      })}
    </svg>
  );
}

type PitchView = "edited" | "original";

export function FootballPitch(props: PitchProps) {
  const { catalogue, formation, draft, original, squad, selectedSlot, onSelect, onSwap, disabled } = props;
  const [view, setView] = useState<PitchView>("edited");
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const selectedPlayer = selectedSlot ? squad.find((p) => p.id === draft.assignments[selectedSlot]) : null;

  const showOriginal = view === "original" && !!original;
  const shownFormation = showOriginal ? (formationById(catalogue, original.formation) ?? formation) : formation;
  const shownDraft = showOriginal ? original : draft;
  const arrows = useMemo(() => instructionArrows(catalogue, shownFormation, shownDraft), [catalogue, shownFormation, shownDraft]);

  // Mouse drags start after a short move so a click still selects; touch drags need a brief hold so the page can scroll.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  // Activity hides rather than unmounts pages; temporary modal state must close.
  useLayoutEffect(() => () => setExpanded(false), []);

  const handleMarker = (slotId: string) => {
    if (disabled) return;
    if (!selectedSlot) onSelect(slotId);
    else if (selectedSlot === slotId) onSelect(null);
    else {
      onSwap(selectedSlot, slotId);
      onSelect(null);
    }
  };

  const onDragStart = (e: DragStartEvent) => {
    setDragging(String(e.active.id));
    onSelect(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const from = String(e.active.id);
    const to = e.over ? String(e.over.id) : null;
    // Only occupied slots are droppable, so any target is a valid swap.
    if (to && to !== from) onSwap(from, to);
  };

  const content = (
    <div
      className={cn(
        "flex flex-col gap-3",
        expanded && "fixed inset-0 z-50 items-center justify-center bg-bg/95 p-3 backdrop-blur-md sm:p-6",
      )}
    >
      {expanded ? <DialogPrimitive.Title className="sr-only">Pitch, full screen</DialogPrimitive.Title> : null}
      <div className={cn("flex flex-wrap items-center justify-between gap-2", expanded && "w-full max-w-[min(100%,calc((100dvh-9rem)*105/68))]")}>
        {original ? (
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => {
              if (!v) return;
              setView(v as PitchView);
              onSelect(null);
            }}
            aria-label="Pitch view"
            className="w-52"
          >
            <ToggleGroupItem value="edited">Your XI</ToggleGroupItem>
            <ToggleGroupItem value="original">Original</ToggleGroupItem>
          </ToggleGroup>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          {arrows.length ? (
            <span className="hidden items-center gap-1.5 text-[11px] text-muted sm:flex">
              <span className="h-px w-4 border-t border-dashed border-accent" aria-hidden /> Instruction changes
            </span>
          ) : null}
          <Button
            ref={expandButton}
            variant="outline"
            size="icon-sm"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Exit full screen" : "Show pitch full screen"}
            aria-pressed={expanded}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${slotName(formation, active.id)}.`,
            onDragOver: ({ over }) => (over ? `Over ${slotName(formation, over.id)}.` : ""),
            onDragEnd: ({ active, over }) =>
              over && over.id !== active.id ? `Swapped ${slotName(formation, active.id)} with ${slotName(formation, over.id)}.` : "Drag cancelled.",
            onDragCancel: () => "Drag cancelled.",
          },
        }}
      >
        <div
          className={cn(
            "relative mx-auto aspect-[68/105] w-full max-w-[440px] touch-manipulation overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#1b3a22] to-[#13291a] md:aspect-[105/68] md:max-w-none",
            expanded && "max-w-[min(100%,calc((100dvh-9rem)*68/105))] md:max-w-[min(100%,calc((100dvh-9rem)*105/68))]",
            showOriginal && "from-[#1d2a22] to-[#151f19]",
          )}
          role="group"
          aria-label={
            showOriginal
              ? `Original lineup, ${shownFormation.name}. Read only.`
              : `Pitch, ${formation.name}. Select a player to edit instructions, then select another player to swap positions. With a mouse or touch you can also drag one player onto another.`
          }
        >
          <div className="md:hidden">
            <PitchLines vertical />
            <ArrowLayer arrows={arrows} vertical />
          </div>
          <div className="hidden md:block">
            <PitchLines />
            <ArrowLayer arrows={arrows} />
          </div>
          <span className="pointer-events-none absolute right-3 top-3 hidden rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/60 md:block">
            Attacking →
          </span>
          <span className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/60 md:hidden">
            Attacking ↑
          </span>
          {showOriginal ? (
            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">
              Original · read only
            </span>
          ) : null}
          {shownFormation.slots.map((slot) => {
            const pid = shownDraft.assignments[slot.id];
            const player = squad.find((p) => p.id === pid);
            if (!player) return null;
            if (showOriginal) return <StaticMarker key={slot.id} player={player} role={slot.role} slotLabel={slot.label} x={slot.x} y={slot.y} />;
            return (
              <PlayerMarker
                key={slot.id}
                {...props}
                slotId={slot.id}
                slotLabel={slot.label}
                x={slot.x}
                y={slot.y}
                player={player}
                selected={selectedSlot === slot.id}
                swapTarget={(!!selectedSlot && selectedSlot !== slot.id) || (!!dragging && dragging !== slot.id)}
                onActivate={() => handleMarker(slot.id)}
              />
            );
          })}
        </div>
      </DndContext>
      <p className={cn("text-center text-xs text-muted", expanded && "max-w-xl")} aria-live="polite">
        {showOriginal ? (
          "The lineup as it stood at the checkpoint. Switch back to Your XI to edit."
        ) : selectedPlayer ? (
          <>
            <span className="text-accent">{selectedPlayer.name}</span> selected — choose another player to swap positions, or
            edit instructions.
          </>
        ) : (
          "Select or drag a player to edit instructions or swap positions. Positions are a tactical layout, not tracking data."
        )}
      </p>
    </div>);
  // Reuse Radix's modal focus containment, inert background and Escape handling.
  // Portal to body keeps the pitch above the page header's stacking context.
  return <DialogPrimitive.Root open={expanded} onOpenChange={setExpanded}>
    {expanded ? <DialogPrimitive.Portal><DialogPrimitive.Content asChild aria-describedby={undefined}
      onCloseAutoFocus={(event) => { event.preventDefault(); expandButton.current?.focus(); }}>
      {content}
    </DialogPrimitive.Content></DialogPrimitive.Portal> : content}
  </DialogPrimitive.Root>;
}

function slotName(formation: Formation, id: string | number) {
  return formation.slots.find((s) => s.id === id)?.label ?? String(id);
}

function StaticMarker({ player, role, slotLabel, x, y }: { player: LineupPlayer; role: LineupPlayer["position"]; slotLabel: string; x: number; y: number }) {
  return (
    <div
      style={markerStyle(x, y)}
      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 p-1 left-[var(--v-left)] top-[var(--v-top)] md:left-[var(--h-left)] md:top-[var(--h-top)]"
    >
      <span className="grid size-9 place-items-center rounded-full border-2 border-white/50 bg-bg/80 font-display text-[15px] font-bold tabular text-fg/85 sm:size-10">
        {player.shirt_number ?? role}
      </span>
      <span className="max-w-[78px] truncate rounded-md bg-black/55 px-1.5 py-px text-[10px] font-medium leading-tight text-white/85 sm:text-[11px]">
        {player.name.split(" ").slice(-1)[0]}
      </span>
      <span className="sr-only">{slotLabel}</span>
    </div>
  );
}

function PlayerMarker({
  catalogue,
  formation,
  draft,
  squad,
  slotId,
  slotLabel,
  x,
  y,
  player,
  selected,
  swapTarget,
  changedPlayers,
  errorSlots,
  warningSlots,
  onActivate,
  onSelect,
  onSwap,
  onInstruction,
  disabled,
}: PitchProps & {
  slotId: string;
  slotLabel: string;
  x: number;
  y: number;
  player: LineupPlayer;
  selected: boolean;
  swapTarget: boolean;
  onActivate: () => void;
}) {
  const drag = useDraggable({ id: slotId, disabled });
  const drop = useDroppable({ id: slotId, disabled });
  const isDragging = drag.isDragging;
  const isOver = drop.isOver && !isDragging;
  const slot = formation.slots.find((s) => s.id === slotId)!;
  const defs = catalogue.player_instructions[slot.role];
  const values = draft.player_instructions[player.id] ?? {};
  const changed = changedPlayers.has(player.id);
  const hasError = errorSlots.has(slotId);
  const hasWarning = warningSlots.has(slotId);
  const surname = player.name.split(" ").slice(-1)[0];
  const outOfPosition = catalogue.backend ? !player.eligible_positions?.includes(slot.role) : catalogue.role_groups[slot.role] !== catalogue.role_groups[player.position];

  const style: React.CSSProperties = {
    ...markerStyle(x, y),
    // Tailwind's translate utilities use the `translate` property, so `transform` is free for the drag offset.
    transform: drag.transform ? `translate3d(${drag.transform.x}px, ${drag.transform.y}px, 0)` : undefined,
  };

  return (
    <Popover open={selected} onOpenChange={(o) => !o && onSelect(null)}>
      <PopoverAnchor asChild>
        <button
          type="button"
          ref={(el) => {
            drag.setNodeRef(el);
            drop.setNodeRef(el);
          }}
          {...drag.listeners}
          data-player-marker
          disabled={disabled}
          onClick={onActivate}
          style={style}
          aria-pressed={selected}
          aria-label={`${player.name}, ${slotLabel}${player.shirt_number === null ? ", shirt number unavailable" : `, number ${player.shirt_number}`}${outOfPosition ? ", incompatible role" : ""}${changed ? ", changed" : ""}${
            swapTarget ? ". Press to swap with the selected player" : selected ? ". Selected" : ""
          }`}
          className={cn(
            "group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 touch-manipulation select-none flex-col items-center gap-1 rounded-xl p-1 outline-offset-2 transition-[left,top] duration-500 ease-out cursor-pointer",
            "left-[var(--v-left)] top-[var(--v-top)] md:left-[var(--h-left)] md:top-[var(--h-top)]",
            isDragging && "z-30 cursor-grabbing transition-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]",
            isOver && "scale-110",
          )}
        >
          <span
            className={cn(
              "relative grid size-9 place-items-center rounded-full border-2 font-display text-[15px] font-bold tabular shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-all sm:size-10",
              selected
                ? "scale-110 border-accent bg-accent text-accent-fg"
                : hasError
                  ? "border-danger bg-bg text-fg"
                  : "border-white/80 bg-bg/90 text-fg group-hover:border-accent",
              swapTarget && "border-dashed border-accent/80",
              isOver && "border-solid border-accent bg-accent/25",
            )}
          >
            {player.shirt_number ?? slot.role}
            {changed ? <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border border-bg bg-accent" aria-hidden /> : null}
            {hasWarning || outOfPosition ? (
              <TriangleAlert className="absolute -bottom-1 -right-1.5 size-3.5 fill-bg text-warn" aria-hidden />
            ) : null}
          </span>
          <span className="max-w-[78px] truncate rounded-md bg-black/55 px-1.5 py-px text-[10px] font-medium leading-tight text-white sm:text-[11px]">
            {surname}
          </span>
          <span className="sr-only">{slotLabel}</span>
        </button>
      </PopoverAnchor>
      <PopoverContent
        side="top"
        className="w-80"
        onInteractOutside={(e) => {
          const t = e.target as HTMLElement | null;
          if (t?.closest("[data-player-marker]")) e.preventDefault();
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium">{player.name}</p>
            <p className="mt-0.5 text-xs text-muted">
              {player.shirt_number === null ? "Shirt number unavailable" : `#${player.shirt_number}`} · Role {player.position} · Playing {slotLabel}
            </p>
          </div>
          <button type="button" onClick={() => onSelect(null)} className="rounded-full p-1 text-muted hover:text-fg cursor-pointer" aria-label="Close player editor">
            <X className="size-4" />
          </button>
        </div>
        {outOfPosition ? (
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-warn/10 px-2.5 py-1.5 text-xs text-[#fcd34d]">
            <TriangleAlert className="size-3.5" aria-hidden /> {catalogue.backend ? "Incompatible role — backend validation blocks this assignment." : "Out of position in the standalone mock model."}
          </p>
        ) : null}
        <div className="mt-4 space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Instructions for {slotLabel}</p>
          {defs.map((d) => {
            const current = values[d.key] ?? d.default;
            const opt = d.options.find((o) => o.value === current);
            return (
              <div key={d.key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm" id={`lbl-${player.id}-${d.key}`}>
                    {d.label}
                  </label>
                  {current !== d.default ? <Badge variant="accent">Changed from default</Badge> : null}
                </div>
                <Select value={current} onValueChange={(v) => onInstruction(player.id, d.key, v)}>
                  <SelectTrigger aria-labelledby={`lbl-${player.id}-${d.key}`} className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {d.options.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {opt ? <p className="text-xs text-muted">{opt.description}</p> : null}
              </div>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5 border-t border-border pt-4">
          <label className="flex items-center gap-1.5 text-sm" id={`swap-${player.id}`}>
            <ArrowLeftRight className="size-3.5 text-muted" aria-hidden /> Swap position with
          </label>
          <Select
            value=""
            onValueChange={(target) => {
              onSwap(slotId, target);
              onSelect(null);
            }}
          >
            <SelectTrigger aria-labelledby={`swap-${player.id}`} className="h-9">
              <SelectValue placeholder="Choose a teammate…" />
            </SelectTrigger>
            <SelectContent>
              {formation.slots
                .filter((s) => s.id !== slotId)
                .map((s) => {
                  const p = squad.find((q) => q.id === draft.assignments[s.id]);
                  return (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label} · {p?.name}
                    </SelectItem>
                  );
                })}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" variant="white" className="mt-4 w-full" onClick={() => onSelect(null)}>
          Done
        </Button>
      </PopoverContent>
    </Popover>
  );
}
