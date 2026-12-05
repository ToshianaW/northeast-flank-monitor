type AssessmentResponse = { stopReason: string | null; text: string | undefined };

export async function completeAssessmentText(
  request: (shorten: boolean) => Promise<AssessmentResponse>,
): Promise<string | null> {
  for (const shorten of [false, true]) {
    const response = await request(shorten);
    if (response.stopReason !== "max_tokens" && response.text?.trim()) return response.text;
  }
  return null;
}
