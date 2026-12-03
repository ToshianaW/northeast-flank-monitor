export const REVIEW_MAX_AGE_HOURS = 24;
const reviewWindowSql = `interval '${REVIEW_MAX_AGE_HOURS} hours'`;

/** Oldest event date eligible for review, based on the UTC calendar day. */
export function oldestReviewEventDate(now = new Date()): Date {
  const day = new Date(now.getTime() - REVIEW_MAX_AGE_HOURS * 3_600_000);
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

/** SQL cutoff for the publication timestamp, falling back to fetch time for undated articles. */
export const REVIEW_ARTICLE_CUTOFF = `now() - ${reviewWindowSql}`;

/** SQL predicate for an events row aliased as e. Both the event and its evidence must be fresh. */
export const FRESH_REVIEW_EVENT = `
  e.event_date >= ((${REVIEW_ARTICLE_CUTOFF}) AT TIME ZONE 'UTC')::date
  AND COALESCE(
    (SELECT max(COALESCE(r.published_at, r.fetched_at)) >= ${REVIEW_ARTICLE_CUTOFF}
     FROM event_sources evidence
     JOIN raw_documents r ON r.url = evidence.article_url
     WHERE evidence.event_id = e.event_id AND evidence.relationship = 'SUPPORTS'),
    true
  )
`;
