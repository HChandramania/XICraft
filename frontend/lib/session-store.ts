"use client";

/**
 * Session-scoped client storage. Drafts survive a round trip to the results
 * screen and a page refresh; nothing is persisted beyond the browser session
 * (persistent simulation history is out of scope).
 */
import type { SimulationResult, TacticsDraft } from "@/types/api";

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
  get: (snapshotId: string) => read<TacticsDraft>(k.draft(snapshotId)),
  set: (snapshotId: string, d: TacticsDraft) => write(k.draft(snapshotId), d),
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
