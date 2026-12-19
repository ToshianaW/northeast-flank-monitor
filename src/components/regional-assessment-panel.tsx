import Link from "next/link";
import type { ConflictAssessment } from "@/lib/regional-assessment";

const NEEDLE_ANGLES = { Low: -60, Elevated: 0, High: 60 } as const;

export function RegionalAssessmentPanel({
  assessment,
  history,
  headlines,
}: {
  assessment: ConflictAssessment | null;
  history: readonly ConflictAssessment[];
  headlines: ReadonlyMap<string, string>;
}) {
  const level = assessment?.level;
  const score = assessment?.score;
  const previousScore = assessment && history.find((entry) => Date.parse(assessment.date) - Date.parse(entry.date) === 86_400_000)?.score;
  const change = score == null || previousScore == null ? null : Math.round((score - previousScore) * 10) / 10;
  const needleAngle = score == null ? (level ? NEEDLE_ANGLES[level] : null) : -90 + score * 18;
  return (
    <div className="grid gap-4">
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
        <p className="mt-1 text-center text-lg font-semibold text-foreground">{level ?? "Awaiting first assessment"}</p>
        <p className="mt-1 text-center text-xs text-text-secondary">
          {assessment ? <>
            <time dateTime={assessment.date}>{assessment.date}</time> UTC
            {assessment.editorialRevision ? " · Editorial revision" : change !== null && <>{" · "}{change > 0 ? "+" : ""}{change.toFixed(1)} · {assessment.direction}</>}
          </> : "No daily reading is available yet."}
        </p>
        <p className="mt-1 text-center text-xs text-text-muted">Editorial risk index</p>
      </div>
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
