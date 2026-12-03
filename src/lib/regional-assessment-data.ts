import "server-only";
import { readFile } from "node:fs/promises";
import { getPool } from "@/lib/db";
import type { ConflictAssessment } from "@/lib/regional-assessment";

export async function getRegionalAssessmentHistory(): Promise<ConflictAssessment[]> {
  const { rows } = await getPool().query<{ assessment: ConflictAssessment }>(
    `SELECT assessment FROM regional_risk_assessments ORDER BY assessment_date DESC LIMIT 30`,
  );
  return rows.map(({ assessment }) => assessment);
}

export async function getLocalAssessmentHistory(): Promise<ConflictAssessment[]> {
  try {
    const saved: ConflictAssessment | ConflictAssessment[] = JSON.parse(await readFile(".next/regional-assessment.json", "utf8"));
    return Array.isArray(saved) ? saved : [saved];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
