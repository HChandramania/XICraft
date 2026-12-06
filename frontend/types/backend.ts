/** Wire contracts consumed in Phase 5B. Source: backend/app domain, matches,
 * scenarios, catalog and schemas. No simulation or AI contract is adapted here. */
export type BackendRole = "GK" | "CB" | "FB" | "WB" | "DM" | "CM" | "AM" | "W" | "ST";
export const BACKEND_FORMATIONS = ["4-3-3", "4-2-3-1", "4-4-2", "3-4-3", "3-5-2", "3-4-2-1"] as const;
export type BackendFormation = typeof BACKEND_FORMATIONS[number];
export type Action = "hold_position" | "support_attack" | "get_forward" | "stay_wide" | "move_inside";
export type ControlName = "mentality" | "pressing" | "line" | "width" | "tempo" | "directness";
export interface FieldProvenance {
  field: string; category: "synthetic" | "observed" | "assumed" | "derived" | "unknown";
  source_ref: string; evidence_ids: string[]; method: string | null;
}
export interface TacticalConfig {
  formation: BackendFormation;
  assignments: { slot: number; player_id: string }[];
  tactics: Record<ControlName, number>;
  instructions: { player_id: string; action: Action }[];
}
export interface PlayerState {
  player_id: string; display_name: string; position: BackendRole;
  eligible_positions: BackendRole[]; provenance: FieldProvenance[];
}
export interface TeamState {
  team_id: string; display_name: string; score: number; players: PlayerState[];
  original_plan: TacticalConfig; starting_formation: BackendFormation | null;
  current_formation: BackendFormation | null; current_formation_status: "assumed" | "unknown";
  evidence: { shots: number | null; quality_sum: number | null; shots_with_quality: number | null; category: "synthetic" | "checkpoint" };
  profile: { defensive_width: number; counter_threat: number; status: "assumed" | "synthetic" };
  provenance: FieldProvenance[];
}
export interface MatchState {
  snapshot_id: string; schema_version: "matchstate-v1";
  source_type: "synthetic" | "live" | "historical";
  source_provider: "xicraft-synthetic" | "pitchapi"; provider_match_id: string | null;
  competition: string; match_status: "in_play" | "halftime"; period: "1H" | "HT" | "2H";
  minute: number; remaining_minutes: number; score: [number, number]; teams: [TeamState, TeamState];
  source_updated_at_utc: string | null; retrieved_at_utc: string | null;
  provenance: FieldProvenance[]; missing_data: string[]; assumptions: string[];
}
export interface DemoScenario {
  scenario_id: string; title: string; synthetic: true; snapshot: MatchState;
  suggested_controlled_team_id: string; suggested_alternative: TacticalConfig;
}
export interface ReportedTeam {
  team_id: string; name: string;
  starting_players: { player_id: string; name: string }[];
}
export interface MatchContext {
  reported_stats?: {
    possession: { home: number | null; away: number | null };
    shots: { home: number | null; away: number | null };
    shots_on_target: { home: number | null; away: number | null };
    xg: { home: number | null; away: number | null };
  } | null;
  overview?: {
    teams: [ReportedTeam, ReportedTeam]; score: [number, number];
    minute: number; clock_display: string;
  } | null;
  match_id: string; eligible: boolean; eligibility_code: string | null;
  eligibility_reason: string | null; checkpoint: MatchState | null; retrieved_at_utc: string;
  cache_age_seconds: number; provider_fetched_at: string | null; provider_age_seconds: number | null;
  provider_stale: boolean | null; source_updated_at_utc: null; raw_clock: string | null; consistency: string;
}
export interface StoredSnapshot {
  snapshot_id: string; checkpoint: MatchState; context: MatchContext;
  created_at_utc: string; expires_at_utc: string; content_hash: string; normalizer_version: string;
}
export interface TacticsCatalog {
  model_version: string;
  formations: { formation_id: BackendFormation; name: string; slots: { slot: number; role: BackendRole; eligible_player_roles: BackendRole[]; x: number; y: number }[] }[];
  team_controls: { name: ControlName; minimum: number; maximum: number; neutral: number; suggested_options: number[] }[];
  player_instructions: { role: BackendRole; actions: Action[] }[];
  constraints: string[]; coordinate_status: string;
}
export interface ValidationResult {
  valid: boolean; errors: { location: (string | number)[]; code: string; message: string }[]; warnings: string[];
}
export type ValidationRequest =
  | { snapshot: MatchState; controlled_team_id: string; alternative: TacticalConfig }
  | { snapshot_id: string; controlled_team_id: string; alternative: TacticalConfig };
export interface CoreSession {
  state: MatchState; controlled_team_id: string; source_id: string;
  snapshot_id: string; content_hash: string | null; model_version: string;
}
