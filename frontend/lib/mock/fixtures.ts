/**
 * MOCK BACKEND — clearly labelled synthetic demo scenarios.
 * Team and player names are fictional. No real clubs, crests or players.
 */
import type { LineupPlayer, MatchDetail, MatchSummary, PairedStat, RoleCode, TeamTacticKey } from "@/types/api";
import { FORMATIONS } from "./catalogue";

export interface MockTeam {
  id: string;
  name: string;
  short_name: string;
  formation: string;
  /** Synthetic strength used only by the mock engine. */
  attack: number;
  defence: number;
  style: Record<TeamTacticKey, string>;
  players: LineupPlayer[];
}

const FIRST = ["Theo", "Marco", "Lukas", "Idris", "Rafael", "Owen", "Kenji", "Mateo", "Sami", "Elias", "Noah", "Dario", "Felix", "Jonas", "Adrian", "Malik", "Bruno", "Tomas", "Viktor", "Leon", "Caio", "Hugo", "Ilias", "Nico"];
const LAST = ["Varga", "Okafor", "Lindqvist", "Moreau", "Castell", "Brennan", "Halvorsen", "Ruiz", "Adeyemi", "Kovac", "Duarte", "Fischer", "Nakamura", "Petrov", "Silva", "Achterberg", "Mensah", "Laurent", "Novak", "Quinn", "Esposito", "Tanaka", "Byrne", "Haddad"];

function squad(teamIndex: number, formationId: string): LineupPlayer[] {
  const formation = FORMATIONS.find((f) => f.id === formationId)!;
  const numbers = [1, 3, 4, 5, 2, 6, 8, 10, 11, 9, 7];
  return formation.slots.map((slot, i) => {
    const a = (teamIndex * 3 + i) % FIRST.length;
    const b = (teamIndex * 13 + i) % LAST.length;
    return {
      id: `p_${teamIndex}_${i}`,
      name: `${FIRST[a]} ${LAST[b]}`,
      shirt_number: numbers[i] ?? i + 1,
      position: slot.role as RoleCode,
    };
  });
}

const style = (
  mentality: string,
  pressing: string,
  defensive_line: string,
  width: string,
  tempo: string,
  passing: string,
): Record<TeamTacticKey, string> => ({ mentality, pressing, defensive_line, width, tempo, passing });

const team = (
  idx: number,
  id: string,
  name: string,
  short_name: string,
  formation: string,
  attack: number,
  defence: number,
  st: Record<TeamTacticKey, string>,
): MockTeam => ({ id, name, short_name, formation, attack, defence, style: st, players: squad(idx, formation) });

export const TEAMS: Record<string, MockTeam> = {
  harbour: team(1, "harbour", "Harbour City", "HBC", "4-3-3", 1.65, 0.95, style("balanced", "high", "high", "wide", "fast", "short")),
  northgate: team(2, "northgate", "Northgate Athletic", "NGA", "4-2-3-1", 1.35, 1.0, style("balanced", "medium", "medium", "balanced", "normal", "mixed")),
  redcliffe: team(3, "redcliffe", "Redcliffe Rovers", "RCR", "4-4-2", 1.3, 1.02, style("balanced", "medium", "medium", "wide", "normal", "direct")),
  eastvale: team(4, "eastvale", "Eastvale United", "EVU", "4-1-4-1", 1.25, 0.92, style("defensive", "low", "deep", "narrow", "slow", "short")),
  kingsmere: team(5, "kingsmere", "Kingsmere FC", "KMF", "3-5-2", 1.5, 1.05, style("attacking", "high", "high", "balanced", "fast", "mixed")),
  ironbridge: team(6, "ironbridge", "Ironbridge Town", "IBT", "5-3-2", 1.1, 0.88, style("defensive", "low", "deep", "narrow", "slow", "direct")),
  westbrook: team(7, "westbrook", "Westbrook Albion", "WBA", "4-3-3", 1.45, 1.0, style("balanced", "medium", "medium", "wide", "normal", "short")),
  ardent: team(8, "ardent", "Port Ardent", "PTA", "4-4-2", 1.2, 1.04, style("balanced", "medium", "medium", "balanced", "normal", "mixed")),
};

interface MockMatch {
  id: string;
  competition: string;
  home: string;
  away: string;
  minute: number;
  score: { home: number; away: number };
  status: MatchSummary["status"];
  eligible: boolean;
  reason?: string;
  stats: MatchDetail["stats"];
  formationSource: { home: "reported" | "inferred"; away: "reported" | "inferred" };
}

const ps = (home: number | null, away: number | null): PairedStat => ({ home, away });

export const DEMO_MATCHES: MockMatch[] = [
  {
    id: "demo-harbour-northgate",
    competition: "Synthetic Demo League",
    home: "harbour",
    away: "northgate",
    minute: 60,
    score: { home: 2, away: 1 },
    status: "demo_checkpoint",
    eligible: true,
    stats: { possession: ps(58, 42), shots: ps(12, 7), shots_on_target: ps(5, 3), xg: ps(1.64, 0.82) },
    formationSource: { home: "reported", away: "reported" },
  },
  {
    id: "demo-redcliffe-eastvale",
    competition: "Synthetic Demo League",
    home: "redcliffe",
    away: "eastvale",
    minute: 45,
    score: { home: 0, away: 0 },
    status: "demo_checkpoint",
    eligible: true,
    stats: { possession: ps(51, 49), shots: ps(6, 4), shots_on_target: ps(2, 1), xg: null },
    formationSource: { home: "reported", away: "inferred" },
  },
  {
    id: "demo-kingsmere-ironbridge",
    competition: "Synthetic Demo Cup",
    home: "kingsmere",
    away: "ironbridge",
    minute: 72,
    score: { home: 0, away: 1 },
    status: "demo_checkpoint",
    eligible: true,
    stats: { possession: ps(67, 33), shots: ps(15, 4), shots_on_target: ps(4, 2), xg: ps(1.21, 0.58) },
    formationSource: { home: "reported", away: "reported" },
  },
  {
    id: "demo-westbrook-ardent",
    competition: "Synthetic Demo Cup",
    home: "westbrook",
    away: "ardent",
    minute: 90,
    score: { home: 1, away: 1 },
    status: "finished",
    eligible: false,
    reason: "Full time — no regulation time remains to simulate.",
    stats: { possession: ps(55, 45), shots: ps(13, 9), shots_on_target: ps(4, 4), xg: ps(1.33, 1.02) },
    formationSource: { home: "reported", away: "reported" },
  },
];

export function toSummary(m: MockMatch): MatchSummary {
  const h = TEAMS[m.home]!;
  const a = TEAMS[m.away]!;
  return {
    id: m.id,
    source: "demo",
    is_synthetic: true,
    competition: m.competition,
    home: { id: h.id, name: h.name, short_name: h.short_name },
    away: { id: a.id, name: a.name, short_name: a.short_name },
    score: m.score,
    minute: m.minute,
    status: m.status,
    eligibility: m.eligible
      ? { eligible: true, controllable_sides: ["home", "away"] }
      : { eligible: false, controllable_sides: [], reason: m.reason },
  };
}

export function toDetail(m: MockMatch, fetchedAt: string): MatchDetail {
  const h = TEAMS[m.home]!;
  const a = TEAMS[m.away]!;
  return {
    ...toSummary(m),
    checkpoint_minute: m.minute,
    stats: m.stats,
    lineups: {
      home: { formation: h.formation, formation_source: m.formationSource.home, lineup_status: "current", players: h.players },
      away: { formation: a.formation, formation_source: m.formationSource.away, lineup_status: "current", players: a.players },
    },
    provenance: {
      provider: "Synthetic demo fixture",
      fetched_at: fetchedAt,
      freshness: "fresh",
      notes: [
        "Synthetic demo scenario — not a real match and not a real replay.",
        ...(m.stats.xg ? [] : ["Expected goals (xG) not supplied for this checkpoint."]),
      ],
    },
  };
}
