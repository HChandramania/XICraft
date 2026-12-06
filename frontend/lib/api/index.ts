/**
 * Typed endpoint wrappers. Paths are PROVISIONAL — confirm against
 * docs/backend/api-reference.md and docs/backend/ai-api-reference.md.
 */
import type {
  AIAnalysis,
  AIStatus,
  Catalogue,
  MatchDetail,
  MatchListResponse,
  MatchSource,
  Side,
  SimulationResult,
  Snapshot,
  TacticsDraft,
  ValidationResponse,
} from "@/types/api";
import { request } from "./client";

export const matchesApi = {
  list: (source: MatchSource) => request<MatchListResponse>(`/matches?source=${source}`),
  get: (id: string) => request<MatchDetail>(`/matches/${encodeURIComponent(id)}`),
};

export const catalogueApi = {
  get: () => request<Catalogue>(`/catalogue`),
};

export const snapshotsApi = {
  create: (matchId: string, side: Side) =>
    request<Snapshot>(`/snapshots`, {
      method: "POST",
      body: { match_id: matchId, side },
      dedupeKey: `snapshot:${matchId}:${side}`,
    }),
  get: (id: string) => request<Snapshot>(`/snapshots/${encodeURIComponent(id)}`),
};

export const tacticsApi = {
  validate: (snapshotId: string, tactics: TacticsDraft) =>
    request<ValidationResponse>(`/tactics/validate`, { method: "POST", body: { snapshot_id: snapshotId, tactics } }),
};

export const simulationApi = {
  run: (snapshotId: string, tactics: TacticsDraft, idempotencyKey: string) =>
    request<SimulationResult>(`/simulations`, {
      method: "POST",
      body: { snapshot_id: snapshotId, tactics, idempotency_key: idempotencyKey },
      dedupeKey: `simulate:${idempotencyKey}`,
    }),
  get: (id: string) => request<SimulationResult>(`/simulations/${encodeURIComponent(id)}`),
};

export const aiApi = {
  status: () => request<AIStatus>(`/ai/status`),
  diagnosis: (snapshotId: string) =>
    request<AIAnalysis>(`/ai/diagnosis`, { method: "POST", body: { snapshot_id: snapshotId }, dedupeKey: `diag:${snapshotId}` }),
  explanation: (resultId: string) =>
    request<AIAnalysis>(`/ai/explanation`, { method: "POST", body: { result_id: resultId }, dedupeKey: `expl:${resultId}` }),
};

export { ApiError, IS_MOCK, API_BASE_URL } from "./client";
