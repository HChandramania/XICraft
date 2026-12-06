/**
 * Draft-editing helpers. These manipulate the tactical layout only
 * (who stands in which catalogue slot, which catalogue options are chosen).
 * They perform no outcome modelling — all numbers come from the backend.
 */
import type { Catalogue, Formation, FormationSlot, LineupPlayer, RoleCode, TacticsDraft } from "@/types/api";

export function formationById(c: Catalogue, id: string): Formation | undefined {
  return c.formations.find((f) => f.id === id);
}

export function defaultInstructions(c: Catalogue, role: RoleCode): Record<string, string> {
  return Object.fromEntries(c.player_instructions[role].map((d) => [d.key, d.default]));
}

export interface InstructionReset {
  playerId: string;
  slotLabel: string;
  keys: string[];
}

/** Keep compatible instruction values for the new role; reset the rest. */
function adaptInstructions(
  c: Catalogue,
  role: RoleCode,
  current: Record<string, string> | undefined,
): { values: Record<string, string>; reset: string[] } {
  const defs = c.player_instructions[role];
  const values: Record<string, string> = {};
  const reset: string[] = [];
  for (const d of defs) {
    const v = current?.[d.key];
    values[d.key] = v && d.options.some((o) => o.value === v) ? v : d.default;
  }
  for (const [k, v] of Object.entries(current ?? {})) {
    const d = defs.find((x) => x.key === k);
    const lost = !d || !d.options.some((o) => o.value === v);
    // Only warn when a deliberate (non-default) choice is lost.
    const wasDefault = Object.values(c.player_instructions).flat().some((x) => x.key === k && x.default === v);
    if (lost && !wasDefault) reset.push(k);
  }
  return { values, reset };
}

const dist = (a: FormationSlot, b: FormationSlot) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/**
 * Deterministic slot reassignment when the formation changes. Every player
 * keeps a slot: exact role matches first, then the same role group, then the
 * nearest remaining slot. The goalkeeper always stays in goal.
 */
export function switchFormation(
  c: Catalogue,
  draft: TacticsDraft,
  newFormationId: string,
): { draft: TacticsDraft; resets: InstructionReset[] } {
  const oldF = formationById(c, draft.formation);
  const newF = formationById(c, newFormationId);
  if (!oldF || !newF || oldF.id === newF.id) return { draft, resets: [] };

  const pool = oldF.slots.map((slot) => ({ slot, pid: draft.assignments[slot.id]! }));
  const assigned: Record<string, string> = {};
  const open = new Set(newF.slots.map((s) => s.id));
  const group = (r: RoleCode) => c.role_groups[r];

  const passes: ((from: FormationSlot, to: FormationSlot) => boolean)[] = [
    (a, b) => a.role === b.role,
    (a, b) => group(a.role) === group(b.role),
    (a, b) => (a.role === "GK") === (b.role === "GK"),
  ];
  for (const match of passes) {
    for (const target of newF.slots) {
      if (!open.has(target.id)) continue;
      let best = -1;
      for (let i = 0; i < pool.length; i++) {
        if (!match(pool[i]!.slot, target)) continue;
        if (best === -1 || dist(pool[i]!.slot, target) < dist(pool[best]!.slot, target)) best = i;
      }
      if (best >= 0) {
        assigned[target.id] = pool[best]!.pid;
        open.delete(target.id);
        pool.splice(best, 1);
      }
    }
  }

  const resets: InstructionReset[] = [];
  const player_instructions: TacticsDraft["player_instructions"] = {};
  for (const slot of newF.slots) {
    const pid = assigned[slot.id]!;
    const { values, reset } = adaptInstructions(c, slot.role, draft.player_instructions[pid]);
    player_instructions[pid] = values;
    if (reset.length) resets.push({ playerId: pid, slotLabel: slot.label, keys: reset });
  }
  return { draft: { ...draft, formation: newF.id, assignments: assigned, player_instructions }, resets };
}

/** Swap two players' slots; instructions adapt to their new roles. */
export function swapSlots(
  c: Catalogue,
  draft: TacticsDraft,
  slotA: string,
  slotB: string,
): { draft: TacticsDraft; resets: InstructionReset[] } {
  const f = formationById(c, draft.formation);
  if (!f || slotA === slotB) return { draft, resets: [] };
  const a = draft.assignments[slotA];
  const b = draft.assignments[slotB];
  if (!a || !b) return { draft, resets: [] };
  const assignments = { ...draft.assignments, [slotA]: b, [slotB]: a };
  const player_instructions = { ...draft.player_instructions };
  const resets: InstructionReset[] = [];
  for (const [slotId, pid] of [
    [slotA, b],
    [slotB, a],
  ] as const) {
    const slot = f.slots.find((s) => s.id === slotId)!;
    const { values, reset } = adaptInstructions(c, slot.role, draft.player_instructions[pid]);
    player_instructions[pid] = values;
    if (reset.length) resets.push({ playerId: pid, slotLabel: slot.label, keys: reset });
  }
  return { draft: { ...draft, assignments, player_instructions }, resets };
}

export function slotOfPlayer(draft: TacticsDraft, pid: string) {
  return Object.entries(draft.assignments).find(([, v]) => v === pid)?.[0];
}

export function playerById(squad: LineupPlayer[], id: string) {
  return squad.find((p) => p.id === id);
}

/** Fields that differ from the original snapshot — for "changed" markers only. */
export function changedFields(original: TacticsDraft, draft: TacticsDraft) {
  const team = new Set<string>();
  for (const k of Object.keys(draft.team)) if (draft.team[k as keyof typeof draft.team] !== original.team[k as keyof typeof original.team]) team.add(k);
  const players = new Set<string>();
  const originalSlot = new Map(Object.entries(original.assignments).map(([s, p]) => [p, s]));
  for (const [slot, pid] of Object.entries(draft.assignments)) {
    const sameFormation = original.formation === draft.formation;
    if (sameFormation && originalSlot.get(pid) !== slot) players.add(pid);
    const oi = original.player_instructions[pid] ?? {};
    const ni = draft.player_instructions[pid] ?? {};
    if (Object.keys(ni).some((k) => ni[k] !== oi[k])) players.add(pid);
  }
  const formation = original.formation !== draft.formation;
  return { formation, team, players, any: formation || team.size > 0 || players.size > 0 };
}

/** Stable key for a draft: identical tactics map to the same idempotency key. */
export function draftKey(snapshotId: string, draft: TacticsDraft) {
  const canonical = JSON.stringify(draft, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
  );
  let h = 5381;
  const s = snapshotId + canonical;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `sim_${h.toString(36)}_${s.length.toString(36)}`;
}
