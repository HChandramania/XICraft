/** Actual backend/app/schemas.py simulation wire contract. */
import type { FieldProvenance, TacticalConfig, TeamState } from "./backend";
export interface Outcomes { win: number; draw: number; loss: number }
export type SamplingError = { [K in keyof Outcomes]: number | null };
export interface Parameters {
  team_id: string; shots_per_minute: number; quality: number; horizon: number;
  provenance: string[]; expected_remaining_shots: number; expected_remaining_goals: number;
  sample_mean_remaining_shots: number; sample_mean_remaining_goals: number; expected_final_goals: number;
}
export interface BranchResult {
  probabilities: Outcomes; probability_mc_se: SamplingError; parameters: [Parameters, Parameters];
  final_score_distribution: Record<string, number>; representative_run_index: 0;
  representative_timeline: { minute: number; team_id: string; event_type: "shot"; goal: boolean; quality: number; running_score: [number, number] }[];
  representative_final_score: [number, number];
}
export interface LedgerEntry {
  rule_id: "C01" | "C02" | "C03" | "C04" | "C05" | "BOUND" | "PARAMETER_BOUND";
  team_id: string; variable: "log_rate" | "logit_quality" | "shots_per_minute" | "quality_probability";
  baseline_term: number; alternative_term: number; contribution: number;
  triggering_conditions: string; explanation: string; status: string;
}
export interface SensitivityOutcome {
  range_pp: [number, number]; crosses_zero: boolean; direction_stable: boolean; classification: string;
}
export interface AnalyticalResult extends Outcomes { truncated_tail_bound: number; final_score_distribution: Record<string, number> }
export interface SimulationContext {
  controlled_team_id: string; opposition_team_id: string; initial_score: [number, number]; intervention_minute: number; horizon_minutes: number;
}
export interface SimulationWire {
  schema_version: "simulation-result-v1"; model_version: "xicraft-experimental-v1";
  snapshot_id: string; snapshot_hash: string; synthetic: boolean;
  snapshot_authority: "client-submitted synthetic; not provider-verified" | "server-owned provider checkpoint";
  source_type: "synthetic" | "live" | "historical"; seed: number; runs: number;
  context: SimulationContext; team_order: [string, string]; baseline_plan: TacticalConfig; alternative_plan: TacticalConfig;
  opposition_policy: { team_id: string; fixed_plan: TacticalConfig; attributes: TeamState["profile"]; provenance: FieldProvenance[] };
  baseline: BranchResult; alternative: BranchResult; probability_delta_pp: Outcomes; paired_delta_mc_se_pp: SamplingError;
  rule_ledger: LedgerEntry[]; analytical_baseline: AnalyticalResult; analytical_alternative: AnalyticalResult;
  sensitivity: {
    model_version: string; allocation_version: string; implementation_hash: string; method_version: string;
    snapshot_hash: string; plan_hash: string; config_hash: string; coefficient_hash: string; method: string;
    nominal_delta_pp: Outcomes; tested_configurations: 27; outcomes: { [K in keyof Outcomes]: SensitivityOutcome };
    cases: { case: string; coefficients: Record<string, number>; delta_pp: Outcomes }[];
    evidence_warnings: string[]; assumptions: string[];
  };
  explanation: {
    schema_version: "explanation-v1"; model_version: string; snapshot_hash: string; context: SimulationContext;
    tactical_attributes: (TeamState["profile"] & { team_id: string })[];
    tactical_changes: { field: "formation" | "assignments" | "tactics" | "instructions"; before: unknown; after: unknown }[];
    computed_effects: { evidence_id: string; team_id: string; rule_id: string; variable: string; contribution: number; interpretation: string; status: string }[];
    baseline: Pick<BranchResult, "probabilities" | "parameters">; alternative: Pick<BranchResult, "probabilities" | "parameters">;
    sampled_delta_pp: Outcomes; analytical_delta_pp: Outcomes; sensitivity: { [K in keyof Outcomes]: SensitivityOutcome };
    missing_evidence: string[]; assumptions: string[]; limitations: string[]; authority: string;
  };
  data_quality: string; provenance: FieldProvenance[]; missing_data: string[]; assumptions: string[]; limitations: string[];
  metadata: {
    kernel_version: string; numerical_snapshot_hash: string; config: Record<string, unknown>; config_hash: string;
    coefficients: Record<string, number>; coefficient_hash: string; implementation_hash: string; adapter_hash: string;
    rng: string; python_version: string; regulation_policy: "90 minutes; stoppage time omitted";
  };
}
