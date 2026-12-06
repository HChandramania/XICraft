/**
 * One transport, with backend core adapters and explicit legacy mock opt-in.
 * Simulation results are session-local; real advisory uses validated server evidence.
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
import { request, IS_MOCK, ApiError } from "./client";
import { coreCatalogue, coreMatches, coreSnapshots, coreValidate } from "./core";
import { runCoreSimulation } from "./simulation";
import { simulationStore } from "@/lib/simulation-store";

export const matchesApi = {
  list: (source: MatchSource, signal?: AbortSignal) => IS_MOCK ? request<MatchListResponse>(`/matches?source=${source}`, { signal }) : coreMatches.list(source, signal),
  get: (id: string, signal?: AbortSignal) => IS_MOCK ? request<MatchDetail>(`/matches/${encodeURIComponent(id)}`, { signal }) : coreMatches.get(id, signal),
};

export const catalogueApi = {
  get: (signal?: AbortSignal) => IS_MOCK ? request<Catalogue>(`/catalogue`, { signal }) : coreCatalogue.get(signal),
};

export const snapshotsApi = {
  create: (matchId: string, side: Side, signal?: AbortSignal, expectedTeamId?: string) => !IS_MOCK ? coreSnapshots.create(matchId, side, signal, expectedTeamId) :
    request<Snapshot>(`/snapshots`, {
      method: "POST",
      body: { match_id: matchId, side },
      dedupeKey: `snapshot:${matchId}:${side}`,
      signal,
    }),
  get: (id: string, signal?: AbortSignal) => IS_MOCK ? request<Snapshot>(`/snapshots/${encodeURIComponent(id)}`, { signal }) : coreSnapshots.get(id, signal),
};

export const tacticsApi = {
  validate: (snapshot: Snapshot, tactics: TacticsDraft, signal?: AbortSignal) => !IS_MOCK ? coreValidate(snapshot, tactics, signal) :
    request<ValidationResponse>(`/tactics/validate`, { method: "POST", body: { snapshot_id: snapshot.id, tactics }, signal }),
};

export const simulationApi = {
  run: (snapshot: Snapshot, tactics: TacticsDraft, idempotencyKey: string, signal?: AbortSignal) =>
    !IS_MOCK ? runCoreSimulation(snapshot, tactics, signal) :
    request<SimulationResult>(`/simulations`, {
      method: "POST",
      body: { snapshot_id: snapshot.id, tactics, idempotency_key: idempotencyKey },
      dedupeKey: `simulate:${idempotencyKey}`,
      signal,
    }),
  get: (id: string) => !IS_MOCK ? Promise.resolve().then(() => simulationStore.get(id)) : request<SimulationResult>(`/simulations/${encodeURIComponent(id)}`),
};

export const aiApi = {
  status: () => !IS_MOCK ? Promise.reject(new ApiError(409, "mock_only", "This legacy adapter is for standalone mock mode. Use advisoryApi for backend analysis.")) : request<AIStatus>(`/ai/status`),
  diagnosis: (snapshotId: string) =>
    !IS_MOCK ? Promise.reject(new ApiError(409, "mock_only", "This legacy adapter is for standalone mock mode. Use advisoryApi for backend analysis.")) :
    request<AIAnalysis>(`/ai/diagnosis`, { method: "POST", body: { snapshot_id: snapshotId }, dedupeKey: `diag:${snapshotId}` }),
  explanation: (resultId: string) =>
    !IS_MOCK ? Promise.reject(new ApiError(409, "mock_only", "This legacy adapter is for standalone mock mode. Use advisoryApi for backend analysis.")) :
    request<AIAnalysis>(`/ai/explanation`, { method: "POST", body: { result_id: resultId }, dedupeKey: `expl:${resultId}` }),
};

export { ApiError, IS_MOCK, API_BASE_URL } from "./client";

export { advisoryApi, diagnosisTarget, explanationTarget } from "./advisory";
