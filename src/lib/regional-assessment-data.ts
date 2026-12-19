import "server-only";
import { readFile } from "node:fs/promises";
import { getPool } from "@/lib/db";
import { dailyReadings, type ConflictAssessment } from "@/lib/regional-assessment";

export async function getRegionalAssessmentHistory(): Promise<ConflictAssessment[]> {
  const { rows } = await getPool().query<{ assessment: ConflictAssessment }>(
    `SELECT assessment FROM regional_risk_assessments WHERE jsonb_typeof(assessment->'score') = 'number'
     AND assessment->>'generationIncomplete' IS DISTINCT FROM 'true'
     ORDER BY assessment_date DESC LIMIT 30`,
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

export async function getDashboardAssessmentHistory() {
  const local = process.env.NODE_ENV === "development";
  const history = await (local ? getLocalAssessmentHistory() : getRegionalAssessmentHistory());
  // Production assesses the last complete UTC day. Local previews include today.
  const through = new Date(Date.now() - (local ? 0 : 86_400_000));
  return dailyReadings(history, through.toISOString().slice(0, 10));
}
