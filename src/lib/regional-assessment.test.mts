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
