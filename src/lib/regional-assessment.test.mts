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
