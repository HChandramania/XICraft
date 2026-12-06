"use client";

/**
 * Session-scoped client storage. Drafts survive a round trip to the results
 * screen and a page refresh; nothing is persisted beyond the browser session
 * (persistent simulation history is out of scope).
 */
import type { Catalogue, SimulationResult, Snapshot, TacticsDraft } from "@/types/api";
import { toPlan } from "@/lib/api/core";

const k = {
  draft: (snapshotId: string) => `xicraft:draft:${snapshotId}`,
  result: (id: string) => `xicraft:result:${id}`,
};

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled — non-fatal */
  }
}

export const draftStore = {
  get: (snapshotId: string, snapshot?: Snapshot, catalogue?: Catalogue) => {
    if (!snapshot?.core) return read<TacticsDraft>(k.draft(snapshotId));
    try {
      const saved = read<{ version: number; original: string; draft: TacticsDraft }>(k.draft(snapshotId));
      if (!saved || saved.version !== 1 || saved.original !== JSON.stringify(snapshot.core.state) || (catalogue && !catalogue.formations.some((f) => f.id === saved.draft.formation))) return null;
      const plan = toPlan(saved.draft);
      if (plan.assignments.some((a) => !snapshot.squad.some((p) => p.id === a.player_id)) || plan.instructions.some((i) => !snapshot.squad.some((p) => p.id === i.player_id))) return null;
      return saved.draft;
    } catch { return null; }
  },
  set: (snapshotId: string, d: TacticsDraft, snapshot?: Snapshot) => write(k.draft(snapshotId), snapshot?.core ? { version: 1, original: JSON.stringify(snapshot.core.state), draft: d } : d),
  clear: (snapshotId: string) => {
    try {
      window.sessionStorage.removeItem(k.draft(snapshotId));
    } catch {}
  },
};

export const resultStore = {
  get: (id: string) => read<SimulationResult>(k.result(id)),
  set: (r: SimulationResult) => write(k.result(r.id), r),
};
