export const CONFLICT_DIRECTIONS = ["Further away", "No clear change", "Closer"] as const;

export const CONFLICT_LEVELS = ["Low", "Elevated", "High"] as const;

export type ConflictAssessment = {
  score?: number | null;
  carriedFrom?: string;
  editorialRevision?: boolean;
  generationIncomplete?: boolean;
  level: (typeof CONFLICT_LEVELS)[number] | null;
  date: string;
  direction: (typeof CONFLICT_DIRECTIONS)[number];
  explanation: string;
  uncertainty: string;
  eventIds: string[];
};

export function conflictLevel(score: number): NonNullable<ConflictAssessment["level"]> {
  return score < 3.4 ? "Low" : score < 6.7 ? "Elevated" : "High";
}

// Fill calendar gaps only for display. A carried score must never block a later assessment.
export function dailyReadings(history: readonly ConflictAssessment[], through: string): ConflictAssessment[] {
  const valid = history.filter((item) => item.score != null && !item.generationIncomplete)
    .sort((a, b) => a.date.localeCompare(b.date));
  const readings: ConflictAssessment[] = [];
  let last: ConflictAssessment | undefined;
  let index = 0;
  for (let offset = 29; offset >= 0; offset--) {
    const date = new Date(Date.parse(through) - offset * 86_400_000).toISOString().slice(0, 10);
    while (index < valid.length && valid[index].date <= date) last = valid[index++];
    if (last?.score == null) continue;
    readings.unshift(last.date === date ? last : {
      date, carriedFrom: last.date, score: last.score, level: conflictLevel(last.score),
      direction: "No clear change", explanation: "", uncertainty: "", eventIds: [],
    });
  }
  return readings;
}
