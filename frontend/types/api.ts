/**
 * Presentation models shared with the explicitly selected legacy mock mode.
 *
 * The authoritative contracts live in the backend repository
 * (docs/backend/api-reference.md, docs/backend/ai-api-reference.md,
 * docs/frontend/ai-integration-handoff.md). Those documents were not available
 * when this frontend was built, so these types model the behaviour the
 * frontend requirements describe. Phase 5B wire contracts are in backend.ts;
 * lib/api/core.ts maps verified core responses to these presentation models.
 * Simulation and advisory models below remain legacy/pending Phase 5C/5D.
 */

export type Side = "home" | "away";
export type MatchSource = "live" | "historical" | "demo";
export type MatchStatus = "live" | "half_time" | "finished" | "replay_checkpoint" | "demo_checkpoint";

export interface TeamRef {
  id: string;
  name: string;
  short_name: string;
}

export interface Score {
  home: number;
  away: number;
}

export interface Eligibility {
  eligible: boolean;
  unchecked?: boolean;
  controllable_sides: Side[];
  reason?: string;
}

export interface MatchSummary {
  id: string;
  source: MatchSource;
  is_synthetic: boolean;
  competition: string;
  home: TeamRef;
  away: TeamRef;
  score: Score;
  minute: number | null;
  status: MatchStatus;
  eligibility: Eligibility;
}

export type ListState = "ok" | "empty" | "provider_unavailable" | "replay_unavailable";

export interface MatchListResponse {
  source: MatchSource;
  state: ListState;
  message?: string;
  matches: MatchSummary[];
  fetched_at: string | null;
  stale: boolean;
  coverage: "full" | "partial" | "none";
}

/** A paired statistic. `null` means not supplied — never render it as zero. */
export interface PairedStat {
  home: number | null;
  away: number | null;
}

export interface LineupPlayer {
  id: string;
  name: string;
  shirt_number: number | null;
  eligible_positions?: RoleCode[];
  /** Natural role code, e.g. GK, CB, FB, DM, CM, AM, W, ST. */
  position: RoleCode;
}

export interface Lineup {
  formation: string;
  formation_source: "reported" | "inferred" | "synthetic";
  lineup_status: "starting" | "current";
  players: LineupPlayer[];
  current_formation?: string | null;
  starting_formation?: string | null;
  current_formation_status?: "assumed" | "unknown";
}

export interface Provenance {
  provider: string;
  fetched_at: string | null;
  freshness: "fresh" | "stale" | "unknown";
  notes: string[];
}

export interface MatchDetail extends MatchSummary {
  reported_clock?: string;
  reported_starting_players?: { home: { player_id: string; name: string }[]; away: { player_id: string; name: string }[] };
  checkpoint_minute: number;
  stats: {
    possession: PairedStat | null;
    shots: PairedStat | null;
    shots_on_target: PairedStat | null;
    xg: PairedStat | null;
  };
  lineups: { home: Lineup | null; away: Lineup | null };
  provenance: Provenance;
  context_unavailable?: boolean;
}

/* ------------------------------------------------------------ Catalogue */

export type RoleCode = "GK" | "CB" | "FB" | "WB" | "DM" | "CM" | "AM" | "W" | "ST";
export type RoleGroup = "GK" | "DEF" | "MID" | "FWD";

export interface FormationSlot {
  id: string;
  role: RoleCode;
  label: string;
  /** Tactical layout only — 0 (left) to 100 (right). Not tracking data. */
  x: number;
  /** Tactical layout only — 0 (own goal) to 100 (opponent goal). */
  y: number;
}

export interface Formation {
  id: string;
  name: string;
  slots: FormationSlot[];
}

export interface CatalogueOption {
  value: string;
  label: string;
  description: string;
}

export type TeamTacticKey = "mentality" | "pressing" | "defensive_line" | "width" | "tempo" | "passing";

export interface TeamTacticDimension {
  key: TeamTacticKey;
  label: string;
  description: string;
  /** "toggle" for discrete categories, "ordinal" for ordered options. */
  control: "toggle" | "ordinal";
  options: CatalogueOption[];
}

export interface InstructionDefinition {
  key: string;
  label: string;
  options: CatalogueOption[];
  default: string;
}

export interface Catalogue {
  version: string;
  formations: Formation[];
  team_tactics: TeamTacticDimension[];
  role_groups: Record<RoleCode, RoleGroup>;
  player_instructions: Record<RoleCode, InstructionDefinition[]>;
  backend?: boolean;
}

/* ------------------------------------------------------------- Tactics */

export interface TacticsDraft {
  formation: string;
  /** slot id → player id. Exactly eleven unique players. */
  assignments: Record<string, string>;
  team: Record<TeamTacticKey, string>;
  /** player id → instruction key → option value. */
  player_instructions: Record<string, Record<string, string>>;
}

export interface OppositionProfile {
  formation: string;
  summary: { label: string; value: string }[];
  assumptions: string[];
}

export interface Snapshot {
  id: string;
  match_id: string;
  is_synthetic: boolean;
  source: MatchSource;
  competition: string;
  created_at: string | null;
  expires_at: string | null;
  core?: import("./backend").CoreSession;
  home: TeamRef;
  away: TeamRef;
  controlled_side: Side;
  checkpoint: {
    minute: number;
    remaining_minutes: number;
    score: Score;
  };
  squad: LineupPlayer[];
  original_tactics: TacticsDraft;
  opposition: OppositionProfile;
  data_quality: {
    observed: string[];
    derived: string[];
    assumed: string[];
    unknown: string[];
  };
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export interface ChangeItem {
  kind: "formation" | "team_tactic" | "assignment" | "player_instruction";
  label: string;
  from: string;
  to: string;
}

export interface ValidationResponse {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  changes: ChangeItem[];
}

/* ---------------------------------------------------------- Simulation */

export interface OutcomeProbabilities {
  win: number;
  draw: number;
  loss: number;
}

export interface ForAgainst {
  for: number;
  against: number;
}

export interface ScenarioResult {
  probabilities: OutcomeProbabilities;
  expected_remaining_goals: ForAgainst;
  expected_remaining_shots: ForAgainst;
  chance_quality: ForAgainst;
  top_scorelines: { score: Score; probability: number }[];
}

export interface RuleEffect {
  id: string;
  source: string;
  category: "attacking" | "defensive" | "trade_off";
  description: string;
  metric: string;
  direction: "increase" | "decrease";
  magnitude: string;
}

export type SensitivityClass = "stable_positive" | "stable_negative" | "crosses_zero" | "negligible" | "backend";

export interface Sensitivity {
  nominal_win_delta_pp: number;
  tested_range_pp: [number, number];
  classification: SensitivityClass;
  assumptions_tested: string[];
}

export interface TimelineEvent {
  minute: number;
  team: "controlled" | "opposition";
  type: "shot" | "goal";
  running_score: Score;
}

export interface SimulationResult {
  id: string;
  snapshot_id: string;
  created_at: string;
  expires_at: string | null;
  core?: {
    wire: import("./simulation").SimulationWire;
    simulation_id: string | null;
    session: Snapshot;
    submitted_draft: TacticsDraft;
    plan_identity: string;
    api_base: string;
  };
  model_version: string;
  calibration: "uncalibrated";
  run_count: number;
  controlled_side: Side;
  baseline: ScenarioResult;
  alternative: ScenarioResult;
  delta_pp: OutcomeProbabilities;
  changes: ChangeItem[];
  rule_ledger: RuleEffect[];
  sensitivity: Sensitivity;
  timeline: {
    initial_score: Score;
    final_score: Score;
    events: TimelineEvent[];
  };
}

export interface SimulationRequest {
  snapshot_id: string;
  tactics: TacticsDraft;
  idempotency_key: string;
}

/* ------------------------------------------------------------------ AI */

export interface AIStatus {
  provider_available: boolean;
  model: string | null;
  message: string;
}

export interface AIAnalysis {
  id: string;
  kind: "diagnosis" | "explanation";
  source: "standalone_mock" | "deterministic_fallback";
  model: string | null;
  generated_at: string;
  observations: string[];
  considerations: string[];
  risks: string[];
  evidence: { label: string; value: string }[];
  missing_evidence: string[];
  assumptions: string[];
}

/* -------------------------------------------------------------- Errors */

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
