import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyReadings, type ConflictAssessment } from "./regional-assessment";

const base: ConflictAssessment = {
  date: "2026-12-12", score: 5.5, direction: "No clear change", level: "Elevated",
  explanation: "Original", uncertainty: "", eventIds: ["a"],
};

test("missing, blank and incomplete days retain the last score without recycling evidence", () => {
  const history = dailyReadings([
    { ...base, date: "2026-12-15", generationIncomplete: true, score: 7 },
    { ...base, date: "2026-12-13", score: null }, base,
  ], "2026-12-15");
  assert.equal(history.length, 4);
  for (const day of history.slice(0, 3)) {
    assert.equal(day.score, 5.5);
    assert.equal(day.carriedFrom, base.date);
    assert.deepEqual(day.eventIds, []);
  }
});

test("real assessments resume the trend, including zero, with no invented initial score", () => {
  const next = { ...base, date: "2026-12-16", score: 0 };
  const history = dailyReadings([next, base], "2026-12-17");
  assert.equal(history[0].score, 0);
  assert.equal(history[0].carriedFrom, next.date);
  assert.equal(history[1], next);
  assert.equal(history[2].score, 5.5);
  assert.deepEqual(dailyReadings([base], "2026-12-11"), []);
  assert.equal(dailyReadings([base], "2027-03-01").length, 30);
});

test("risk can decrease or increase from the same baseline", async () => {
  const { resolveScore } = await import("../../workers/assessment/scoring.mjs");
  assert.equal(resolveScore(5.5, "Further away", 5.2), 5.2);
  assert.equal(resolveScore(5.5, "Closer", 5.8), 5.8);
  assert.equal(resolveScore(5.5, "No clear change", null), 5.5);
  assert.throws(() => resolveScore(5.5, "Further away", 5.6));
  assert.throws(() => resolveScore(5.5, "Closer", 5.4));
  assert.throws(() => resolveScore(5.5, "Further away", 5.49));
  assert.throws(() => resolveScore(5.5, "Closer", null));
});

test("verified changes in readiness and exercises qualify in both directions", async () => {
  const { canSupportChange } = await import("../../workers/assessment/scoring.mjs");
  const event = { date: base.date, type: "EXERCISE", confidence: "HIGH", contradicted: false } as const;
  assert.ok(canSupportChange(event, base.date));
  assert.ok(canSupportChange({ ...event, type: "READINESS_CHECK" }, base.date));
  assert.ok(canSupportChange({ ...event, type: "EQUIPMENT_MOVEMENT" }, base.date));
  assert.ok(!canSupportChange({ ...event, confidence: "MODERATE" }, base.date));
  assert.ok(!canSupportChange({ ...event, contradicted: true }, base.date));
  assert.ok(!canSupportChange({ ...event, type: "POLITICAL_SIGNALING" }, base.date));
  assert.ok(!canSupportChange(event, "2026-12-13"));
});

test("moderate movement requires new activity and a separate publisher and article within seven prior days", async () => {
  const { movementLimit, comparisonDays } = await import("../../workers/assessment/scoring.mjs");
  const date = "2026-01-03";
  const current = { date, id: "1", type: "READINESS_CHECK", confidence: "MODERATE", contradicted: false,
    sources: [{ publisher: 1, article: 1 }] } as const;
  const event = { ...current, sources: [...current.sources] };
  const earlier = { ...event, id: "2", date: "2025-12-27", sources: [{ publisher: 2, article: 2 }] };
  assert.equal(comparisonDays(date).length, 8);
  assert.equal(movementLimit([event, earlier], date), 0.4);
  assert.equal(movementLimit([event, { ...earlier, date }], date), 0.4);
  assert.equal(movementLimit([earlier], date), 0);
  for (const invalid of [
    { date: "2025-12-26" }, { contradicted: true }, { confidence: "UNVERIFIED" },
    { type: "OFFICIAL_WARNING" as const }, { sources: [{ publisher: 1, article: 2 }] },
    { sources: [{ publisher: 2, article: 1 }] },
  ]) assert.equal(movementLimit([event, { ...earlier, ...invalid }], date), 0);
  assert.equal(movementLimit([{ ...event, confidence: "HIGH" }], date), 1.5);
});

test("movement limits are symmetric and insufficient evidence cannot move a score", async () => {
  const { validateMovement } = await import("../../workers/assessment/scoring.mjs");
  for (const sign of [-1, 1]) {
    validateMovement(5.5, 5.5 + sign * 0.4, 0.4);
    validateMovement(5.5, 5.5 + sign * 1.5, 1.5);
    assert.throws(() => validateMovement(5.5, 5.5 + sign * 0.1, 0));
    assert.throws(() => validateMovement(5.5, 5.5 + sign * 0.5, 0.4));
    assert.throws(() => validateMovement(5.5, 5.5 + sign * 1.6, 1.5));
  }
});

test("uncited comparisons retry before publication", async () => {
  const { completeAssessmentText } = await import("../../workers/assessment/response.mjs");
  const response = (eventIds: string[]) => JSON.stringify({ explanation: "Stable", uncertainty: "Limited", eventIds });
  const result = await completeAssessmentText(async retry => ({
    stopReason: "end_turn", text: response(retry ? ["a", "b"] : []),
  }));
  assert.equal(result, response(["a", "b"]));
  assert.equal(await completeAssessmentText(async () => ({ stopReason: "end_turn", text: response([]) })), null);
});
