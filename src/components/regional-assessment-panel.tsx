import Link from "next/link";
import type { ConflictAssessment } from "@/lib/regional-assessment";

const NEEDLE_ANGLES = { Low: -60, Elevated: 0, High: 60 } as const;

function AssessmentTrend({ history }: { history: readonly ConflictAssessment[] }) {
  const scored = history.flatMap(({ date, score }) => score == null ? [] : [{ date, score, time: Date.parse(date) }]).reverse();
  if (!scored.length) return null;
  const first = scored[0];
  const last = scored[scored.length - 1];
  const span = Math.max(last.time - first.time, 86_400_000);
  const points = scored.map((reading) => ({
    ...reading, x: scored.length === 1 ? 50 : 2 + 96 * (reading.time - first.time) / span, y: 100 - reading.score * 10,
  }));
  return (
    <figure className="grid gap-2 border-t border-border pt-4">
      <figcaption className="text-sm font-medium text-foreground">Daily score trend</figcaption>
      <div className="grid grid-cols-[auto_1fr] gap-x-2">
        <div aria-hidden="true" className="flex flex-col justify-between text-right font-mono text-xs text-text-muted"><span>10</span><span>5</span><span>0</span></div>
        <div role="img" aria-label={scored.map(({ date, score }) => `${date}: ${score.toFixed(1)} out of 10`).join("; ")}
          className="relative aspect-[3/1] border-y border-border">
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-dashed border-border" />
          {points.map((point, i) => {
            const next = points[i + 1];
            const dx = next ? next.x - point.x : 0;
            const dy = next ? (next.y - point.y) / 3 : 0;
            const position = { left: `${point.x}%`, top: `${point.y}%` };
            return (
              <div key={point.date} aria-hidden="true">
                {next && next.time - point.time === 86_400_000 && (
                  <span className="absolute h-0.5 origin-left bg-orange-400" style={{ ...position, width: `${Math.hypot(dx, dy)}%`, transform: `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)` }} />
                )}
                <span title={`${point.date} · ${point.score.toFixed(1)}/10`} className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-400" style={position} />
              </div>
            );
          })}
        </div>
        <div className="col-start-2 flex justify-between pt-1 font-mono text-xs text-text-muted">
          <time dateTime={first.date}>{first.date.slice(5)}</time>
          {last !== first && <time dateTime={last.date}>{last.date.slice(5)}</time>}
        </div>
      </div>
    </figure>
  );
}

export function RegionalAssessmentPanel({
  assessment,
  history,
  headlines,
  incompleteDate,
}: {
  assessment: ConflictAssessment | null;
  history: readonly ConflictAssessment[];
  headlines: ReadonlyMap<string, string>;
  incompleteDate?: string;
}) {
  const level = assessment?.level;
  const score = assessment?.score;
  const previousScore = assessment && history.find((entry) => Date.parse(assessment.date) - Date.parse(entry.date) === 86_400_000)?.score;
  const change = score == null || previousScore == null ? null : Math.round((score - previousScore) * 10) / 10;
  const needleAngle = score == null ? (level ? NEEDLE_ANGLES[level] : null) : -90 + score * 18;
  return (
    <div className="grid gap-4">
      {incompleteDate && <p className="text-sm text-text-secondary">
        Assessment for <time dateTime={incompleteDate}>{incompleteDate}</time> is unavailable.{assessment && " Showing the last completed reading."}
      </p>}
      <div className="rounded-lg border border-border bg-surface-dark p-4">
        <div className="mx-auto max-w-64">
          <div role="img" aria-label={`Conflict risk gauge: ${score == null ? level ?? "no reading" : `${score.toFixed(1)} out of 10`}`} className="relative aspect-[2/1]">
            <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
              <div className="aspect-square w-full rounded-full bg-[conic-gradient(from_270deg,#4ade80_0deg,#22c55e_52deg,#fb923c_64deg,#f97316_116deg,#ef4444_128deg,#f87171_180deg,transparent_180deg)] [mask-image:radial-gradient(closest-side,transparent_80%,black_81%)]" />
            </div>
            {needleAngle !== null && (
              <>
                <span aria-hidden="true" className="absolute bottom-0 left-1/2 z-10 h-[86%] w-1.5 origin-bottom rounded-full bg-white shadow-[0_0_8px_#000]"
                  style={{ transform: `translateX(-50%) rotate(${needleAngle}deg)` }} />
                <span aria-hidden="true" className="absolute -bottom-1.5 left-1/2 z-20 size-3 -translate-x-1/2 rounded-full border-2 border-white bg-surface-dark" />
              </>
            )}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between text-xs font-medium">
            <span className="text-green-400">0</span><span className="text-orange-400">5</span><span className="text-red-400">10</span>
          </div>
        </div>
        {score != null && <p className="mt-2 text-center font-mono text-4xl font-semibold tabular-nums text-foreground">{score.toFixed(1)}<span className="ml-1 text-base text-text-secondary">/10</span></p>}
        <p className="mt-1 text-center text-lg font-semibold text-foreground">{level ?? "Assessment unavailable"}</p>
        <p className="mt-1 text-center text-xs text-text-secondary">
          {assessment ? <>
            {assessment.editorialRevision ? "Editorial revision" : <>{change !== null && `${change > 0 ? "+" : ""}${change.toFixed(1)} · `}{assessment.direction} since yesterday</>}
            {" · "}<time dateTime={assessment.date}>{assessment.date}</time> UTC
          </> : "No daily reading is available yet."}
        </p>
        <p className="mt-1 text-center text-xs text-text-muted">Editorial risk index</p>
      </div>
      <AssessmentTrend history={history} />
      {assessment && (
        <>
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{assessment.explanation}</p>
          <p className="text-sm leading-relaxed text-text-secondary">{assessment.uncertainty}</p>
          {headlines.size > 0 && (
            <details className="border-t border-border pt-3">
              <summary className="cursor-pointer text-sm font-medium">Events behind this assessment</summary>
              <ul className="mt-2 grid gap-2 text-sm">
                {assessment.eventIds.map((id) => headlines.has(id) && (
                  <li key={id}><Link className="link" href={`/events/${id}`}>{headlines.get(id)}</Link></li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
