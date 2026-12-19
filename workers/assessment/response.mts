type AssessmentResponse = { stopReason: string | null; text: string | undefined };
export const MAX_ASSESSMENT_WORDS = 600;

export async function completeAssessmentText(
  request: (shorten: boolean) => Promise<AssessmentResponse>,
): Promise<string | null> {
  for (const shorten of [false, true]) {
    const response = await request(shorten);
    if (response.stopReason === "max_tokens" || !response.text?.trim()) continue;
    try {
      const { explanation, uncertainty, eventIds } = JSON.parse(response.text);
      if (typeof explanation !== "string" || typeof uncertainty !== "string") continue;
      if (!Array.isArray(eventIds) || !eventIds.length || /\bevent\s+#?\d+\b/i.test(explanation + " " + uncertainty)) continue;
      const words = `${explanation} ${uncertainty}`.match(/\S+/g)?.length ?? 0;
      if (words <= MAX_ASSESSMENT_WORDS) return response.text;
    } catch {
      // Retry incomplete JSON without publishing partial prose.
    }
  }
  return null;
}
