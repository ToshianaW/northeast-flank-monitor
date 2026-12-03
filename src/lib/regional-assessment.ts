export const CONFLICT_DIRECTIONS = ["Further away", "No clear change", "Closer"] as const;

export const CONFLICT_LEVELS = ["Low", "Elevated", "High"] as const;

export type ConflictAssessment = {
  level: (typeof CONFLICT_LEVELS)[number] | null;
  date: string;
  direction: (typeof CONFLICT_DIRECTIONS)[number];
  explanation: string;
  uncertainty: string;
  eventIds: string[];
};
