/**
 * MOCK BACKEND — synthetic tactical catalogue.
 * Stands in for the FastAPI catalogue endpoint until the real contract is wired.
 */
import type { Catalogue, Formation, FormationSlot, RoleCode } from "@/types/api";

const s = (id: string, role: RoleCode, label: string, x: number, y: number): FormationSlot => ({ id, role, label, x, y });

const back4 = [
  s("lb", "FB", "LB", 14, 27),
  s("lcb", "CB", "LCB", 38, 20),
  s("rcb", "CB", "RCB", 62, 20),
  s("rb", "FB", "RB", 86, 27),
];
const back3 = [s("lcb", "CB", "LCB", 27, 21), s("cb", "CB", "CB", 50, 18), s("rcb", "CB", "RCB", 73, 21)];
const gk = s("gk", "GK", "GK", 50, 5);

export const FORMATIONS: Formation[] = [
  {
    id: "4-3-3",
    name: "4-3-3",
    slots: [gk, ...back4, s("dm", "DM", "DM", 50, 39), s("lcm", "CM", "LCM", 30, 52), s("rcm", "CM", "RCM", 70, 52), s("lw", "W", "LW", 16, 74), s("st", "ST", "ST", 50, 83), s("rw", "W", "RW", 84, 74)],
  },
  {
    id: "4-2-3-1",
    name: "4-2-3-1",
    slots: [gk, ...back4, s("ldm", "DM", "LDM", 37, 40), s("rdm", "DM", "RDM", 63, 40), s("lw", "W", "LW", 15, 64), s("am", "AM", "CAM", 50, 62), s("rw", "W", "RW", 85, 64), s("st", "ST", "ST", 50, 84)],
  },
  {
    id: "4-4-2",
    name: "4-4-2",
    slots: [gk, ...back4, s("lm", "W", "LM", 14, 52), s("lcm", "CM", "LCM", 38, 47), s("rcm", "CM", "RCM", 62, 47), s("rm", "W", "RM", 86, 52), s("lst", "ST", "LST", 38, 80), s("rst", "ST", "RST", 62, 80)],
  },
  {
    id: "4-1-4-1",
    name: "4-1-4-1",
    slots: [gk, ...back4, s("dm", "DM", "DM", 50, 36), s("lm", "W", "LM", 14, 57), s("lcm", "CM", "LCM", 36, 55), s("rcm", "CM", "RCM", 64, 55), s("rm", "W", "RM", 86, 57), s("st", "ST", "ST", 50, 83)],
  },
  {
    id: "3-5-2",
    name: "3-5-2",
    slots: [gk, ...back3, s("lwb", "FB", "LWB", 9, 48), s("lcm", "CM", "LCM", 31, 51), s("dm", "DM", "DM", 50, 40), s("rcm", "CM", "RCM", 69, 51), s("rwb", "FB", "RWB", 91, 48), s("lst", "ST", "LST", 38, 80), s("rst", "ST", "RST", 62, 80)],
  },
  {
    id: "3-4-3",
    name: "3-4-3",
    slots: [gk, ...back3, s("lwb", "FB", "LWB", 10, 47), s("lcm", "CM", "LCM", 38, 46), s("rcm", "CM", "RCM", 62, 46), s("rwb", "FB", "RWB", 90, 47), s("lw", "W", "LW", 18, 74), s("st", "ST", "ST", 50, 83), s("rw", "W", "RW", 82, 74)],
  },
  {
    id: "5-3-2",
    name: "5-3-2",
    slots: [gk, s("lwb", "FB", "LWB", 9, 31), s("lcb", "CB", "LCB", 30, 19), s("cb", "CB", "CB", 50, 17), s("rcb", "CB", "RCB", 70, 19), s("rwb", "FB", "RWB", 91, 31), s("lcm", "CM", "LCM", 30, 49), s("cm", "CM", "CM", 50, 45), s("rcm", "CM", "RCM", 70, 49), s("lst", "ST", "LST", 38, 78), s("rst", "ST", "RST", 62, 78)],
  },
];

const opt = (value: string, label: string, description: string) => ({ value, label, description });

export const CATALOGUE: Catalogue = {
  version: "mock-catalogue-0.1",
  formations: FORMATIONS,
  role_groups: { GK: "GK", CB: "DEF", FB: "DEF", WB: "DEF", DM: "MID", CM: "MID", AM: "MID", W: "FWD", ST: "FWD" },
  team_tactics: [
    {
      key: "mentality",
      label: "Mentality",
      description: "Overall risk appetite in and out of possession.",
      control: "toggle",
      options: [
        opt("defensive", "Defensive", "Protect the current state; fewer players commit forward."),
        opt("balanced", "Balanced", "Neutral risk profile."),
        opt("attacking", "Attacking", "Commit more players forward; accept more exposure."),
      ],
    },
    {
      key: "pressing",
      label: "Pressing intensity",
      description: "How aggressively the team engages without the ball.",
      control: "ordinal",
      options: [
        opt("low", "Low", "Hold shape and engage late."),
        opt("medium", "Medium", "Engage in the middle third."),
        opt("high", "High", "Engage early in the opposition half."),
      ],
    },
    {
      key: "defensive_line",
      label: "Defensive line",
      description: "Starting height of the back line.",
      control: "ordinal",
      options: [
        opt("deep", "Deep", "Defend close to own goal; less space behind."),
        opt("medium", "Medium", "Standard line height."),
        opt("high", "High", "Compress the pitch; more space in behind."),
      ],
    },
    {
      key: "width",
      label: "Attacking width",
      description: "How wide the team positions itself in possession.",
      control: "ordinal",
      options: [
        opt("narrow", "Narrow", "Overload central areas."),
        opt("balanced", "Balanced", "Mixed central and wide play."),
        opt("wide", "Wide", "Stretch the opposition across the pitch."),
      ],
    },
    {
      key: "tempo",
      label: "Tempo",
      description: "Speed of ball circulation in possession.",
      control: "ordinal",
      options: [
        opt("slow", "Slow", "Patient circulation; fewer transitions."),
        opt("normal", "Normal", "Standard pace."),
        opt("fast", "Fast", "Quick circulation; more transitions both ways."),
      ],
    },
    {
      key: "passing",
      label: "Passing directness",
      description: "Preferred pass length and verticality.",
      control: "ordinal",
      options: [
        opt("short", "Short", "Work the ball into better positions before shooting."),
        opt("mixed", "Mixed", "Combine short build-up with longer options."),
        opt("direct", "Direct", "Move the ball forward quickly; more, lower-quality attempts."),
      ],
    },
  ],
  player_instructions: {
    WB: [], // Legacy mock formations use FB; real WB actions come from FastAPI.
    GK: [
      { key: "distribution", label: "Distribution", default: "mixed", options: [opt("short", "Short", "Play out to defenders."), opt("mixed", "Mixed", "Choose by situation."), opt("long", "Long", "Kick long towards forwards.")] },
    ],
    CB: [
      { key: "defending", label: "Defending", default: "hold", options: [opt("hold", "Hold position", "Stay in the line."), opt("step_up", "Step up", "Step out to engage receivers early.")] },
    ],
    FB: [
      { key: "support", label: "Attacking support", default: "balanced", options: [opt("stay_back", "Stay back", "Prioritise defensive cover."), opt("balanced", "Balanced", "Support when safe."), opt("overlap", "Overlap", "Run beyond the wide player.")] },
    ],
    DM: [
      { key: "forward_runs", label: "Forward runs", default: "rarely", options: [opt("rarely", "Rarely", "Screen the back line."), opt("sometimes", "Sometimes", "Join attacks selectively."), opt("often", "Often", "Arrive in the box regularly.")] },
    ],
    CM: [
      { key: "forward_runs", label: "Forward runs", default: "sometimes", options: [opt("rarely", "Rarely", "Stay behind the ball."), opt("sometimes", "Sometimes", "Join attacks selectively."), opt("often", "Often", "Arrive in the box regularly.")] },
    ],
    AM: [
      { key: "movement", label: "Movement", default: "hold", options: [opt("hold", "Hold position", "Stay between the lines."), opt("roam", "Roam", "Drift to find space.")] },
    ],
    W: [
      { key: "positioning", label: "Positioning", default: "hug_line", options: [opt("hug_line", "Hug touchline", "Stay wide to stretch play."), opt("cut_inside", "Cut inside", "Move infield onto the stronger foot.")] },
    ],
    ST: [
      { key: "movement", label: "Movement", default: "balanced", options: [opt("hold_up", "Hold up", "Receive with back to goal."), opt("balanced", "Balanced", "Mix of movements."), opt("in_behind", "Run in behind", "Attack the space behind the line.")] },
    ],
  },
};
