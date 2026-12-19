import type { EventType } from "@/lib/event-labels";
import type { ConflictAssessment } from "@/lib/regional-assessment";

const decisiveTypes = new Set<EventType>([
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
