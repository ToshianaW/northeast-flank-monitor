import "server-only";
import { getPool } from "@/lib/db";
import type { ConflictAssessment } from "@/lib/regional-assessment";

export async function getLatestRegionalAssessment(): Promise<ConflictAssessment | null> {
  const { rows } = await getPool().query<{ assessment: ConflictAssessment }>(
    `SELECT assessment FROM regional_risk_assessments ORDER BY assessment_date DESC LIMIT 1`,
  );
  return rows[0]?.assessment ?? null;
}
