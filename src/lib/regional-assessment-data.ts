import "server-only";
import { readFile } from "node:fs/promises";
import { getPool } from "@/lib/db";
import type { ConflictAssessment } from "@/lib/regional-assessment";

export async function getRegionalAssessmentHistory(): Promise<ConflictAssessment[]> {
  const { rows } = await getPool().query<{ assessment: ConflictAssessment }>(
    `SELECT assessment FROM regional_risk_assessments WHERE jsonb_typeof(assessment->'score') = 'number'
     AND assessment->>'generationIncomplete' IS DISTINCT FROM 'true'
     AND assessment_date <= (now() AT TIME ZONE 'UTC')::date
     ORDER BY assessment_date DESC LIMIT 2`,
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
  if (process.env.NODE_ENV !== "development") return getRegionalAssessmentHistory();
  const today = new Date().toISOString().slice(0, 10);
  return (await getLocalAssessmentHistory())
    .filter(item => item.date <= today && item.score != null && !item.generationIncomplete && !item.carriedFrom)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 2);
}
