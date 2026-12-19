import type { EventType } from "@/lib/event-labels";
import type { ConflictAssessment } from "@/lib/regional-assessment";

const decisiveTypes = new Set<EventType>([
  "LOGISTICS", "RAIL_ACTIVITY", "ENGINEERING", "AIRFIELD_ACTIVITY", "ELECTRONIC_WARFARE", "COMMAND_CONTROL", "INFRASTRUCTURE",
  "EXERCISE", "READINESS_CHECK", "EQUIPMENT_MOVEMENT", "AIR_ACTIVITY", "DRONE_ACTIVITY",
  "AIRSPACE_VIOLATION", "BORDER_INCIDENT", "MISSILE_ACTIVITY", "MOBILIZATION", "TROOP_MOVEMENT",
  "RUSSIAN_DEPLOYMENT", "BELARUSIAN_DEPLOYMENT", "NATO_REINFORCEMENT", "AIR_DEFENSE", "NAVAL_ACTIVITY",
]);

export function canSupportChange(event: {
  date: string; type: EventType; confidence: string; contradicted: boolean;
}, date: string) {
  return event.date === date && !event.contradicted && decisiveTypes.has(event.type) &&
    (event.confidence === "HIGH" || event.confidence === "CONFIRMED");
}

export function resolveScore(previous: number | null, direction: ConflictAssessment["direction"], proposed: number | null) {
  if (proposed !== null && (!Number.isFinite(proposed) || proposed < 0 || proposed > 10)) {
    throw new Error("Invalid assessment score");
  }
  const score = proposed === null ? null : Math.round(proposed * 10) / 10;
  if (direction === "No clear change") return previous ?? score;
  if (score === null || (previous !== null && (direction === "Closer" ? score <= previous : score >= previous))) {
    throw new Error("Score disagrees with the direction of change");
  }
  return score;
}

export function comparisonDays(date: string) {
  return Array.from({ length: 8 }, (_, i) => new Date(Date.parse(date) - i * 86_400_000).toISOString().slice(0, 10));
}

type Evidence = Parameters<typeof canSupportChange>[0] & {
  id: string;
  sources: { publisher: number; article: number }[];
};

// Only the reports explicitly linked to the movement count. Other citations are context.
export function movementLimit(events: Evidence[], date: string) {
  const window = new Set(comparisonDays(date));
  const usable = events.filter(e => window.has(e.date) && !e.contradicted && decisiveTypes.has(e.type) &&
    ["MODERATE", "HIGH", "CONFIRMED"].includes(e.confidence));
  if (usable.some(e => canSupportChange(e, date))) return 1.5;
  const sources = usable.flatMap(e => e.sources);
  for (const event of usable) {
    if (event.date !== date) continue;
    if (event.sources.some(a => sources.some(b => a.publisher !== b.publisher && a.article !== b.article))) return 0.4;
  }
  return 0;
}

export function validateMovement(previous: number | null, score: number | null, limit: number) {
  if (!limit || score === null || (previous !== null && Math.round(Math.abs(score - previous) * 10) > limit * 10)) {
    throw new Error("Score change exceeds its supporting evidence");
  }
}
