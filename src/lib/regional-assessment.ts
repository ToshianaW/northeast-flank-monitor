export const CONFLICT_DIRECTIONS = ["Further away", "No clear change", "Closer"] as const;

export const CONFLICT_LEVELS = ["Low", "Elevated", "High"] as const;

export type ConflictAssessment = {
  score?: number | null;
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
