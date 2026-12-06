import type { FieldProvenance } from "./backend";

export interface AdvisoryStatus {
  availability: "disabled" | "missing_credentials" | "free_tier_unconfirmed" | "configured";
  credentials_configured: boolean; supported_capabilities: string[];
  fallback_available: boolean; restrictions: string[];
}

export interface AdvisoryTarget {
  analysis_type: "diagnosis" | "explanation";
  snapshot_id: string;
  controlled_team_id: string;
  simulation_id: string | null;
  key: string;
}
export interface Advisory {
  headline: string;
  sections: { section: string; items: {
    evidence_id: string; category: string; team: string; text: string;
    source_fields: string[]; provenance: FieldProvenance[];
  }[] }[];
  metadata: Omit<AdvisoryTarget, "key"> & {
    response_source: "groq" | "deterministic"; model_identifier: string | null;
    prompt_version: string; evidence_hash: string; generated_at_utc: string;
    fallback_used: boolean; fallback_reason: string | null; cached: boolean;
    limitations: string[]; timings_ms: Record<string, number>;
  };
}
