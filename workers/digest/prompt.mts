import type { IndexResult, Windows } from "@/lib/activity-index";
import { DIGEST_SECTIONS, type DigestSectionKey } from "@/lib/digests";
import type { ConfidenceLevel, EventType, SourceRelationship } from "@/lib/event-labels";

/** Bump whenever SYSTEM_PROMPT or OUTPUT_SCHEMA changes; stored in each digest's _meta. */
export const PROMPT_VERSION = "digest-v7";

export const SECTION_KEYS = DIGEST_SECTIONS.map((s) => s.key) as DigestSectionKey[];
export const LAST_SECTION: DigestSectionKey = "contradictions_unverified";
/**
 * The model's interpretation of today's events against published historical events (decision 24).
 * The only section that may cite historical aliases (H1, H2, ...). When the model leaves it out,
 * code writes HISTORICAL_CONTEXT_LINE.
 */
export const HISTORICAL_SECTION: DigestSectionKey = "historical_context";
/** The sections the model may write: all of them. */
export const MODEL_SECTION_KEYS: DigestSectionKey[] = SECTION_KEYS;

/** Per-section limits, checked in code (check.mts SECTION_LENGTH). The summary has its own. */
export const SECTION_LIMITS: Partial<Record<DigestSectionKey, { sentences: number; words: number }>> = {
  historical_context: { sentences: 4, words: 90 },
  contradictions_unverified: { sentences: 3, words: 70 },
};
export const TOPICAL_LIMIT = { sentences: 2, words: 50 };

/**
 * At most this many historical events go to the model (summaries cut to 300 characters, about
 * 9,000 characters in all), so the one retry still fits the digest spend cap.
 */
export const HISTORICAL_INPUT_LIMIT = 20;

/** What the model sees for one published historical event (public fields, summary shortened). */
export type HistoricalEventInput = {
  alias: string;
  event_date: string;
  event_type: EventType;
  country: string | null;
  headline: string;
  summary: string | null;
};

/** What the model sees for one event. Never excerpts, internal notes, URLs, or article text. */
export type DigestEventInput = {
  alias: string;
  headline: string;
  summary: string | null;
  event_date: string;
  event_type: EventType;
  actor: string | null;
  country: string | null;
  location_name: string | null;
  confidence_level: ConfidenceLevel;
  contradiction_flag: boolean;
  sources: Array<{ name: string; tier: number | null; relationship: SourceRelationship }>;
};

export type DigestOutput = {
  sections: Array<{
    key: string;
    sentences: Array<{ text: string; event_refs: string[] }>;
  }>;
};

type DigestBaseline = { status: Exclude<IndexResult["status"], "computed"> } | ({
  status: "computed";
  preliminary: boolean;
  reportedEvents: number;
  expectedEvents: number;
  band: string;
} & Windows);

export const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sections"],
  properties: {
    sections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "sentences"],
        properties: {
          key: { type: "string", enum: MODEL_SECTION_KEYS },
          sentences: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["text", "event_refs"],
              properties: {
                text: { type: "string" },
                event_refs: { type: "array", items: { type: "string" }, minItems: 1 },
              },
            },
          },
        },
      },
    },
  },
};

export const SYSTEM_PROMPT = `You compile the daily digest for the Northeast Flank Monitor, a public site that records observable military and security activity on NATO's northeastern flank.

You receive the events a human reviewer has already published for one UTC day. Each event has an alias (E1, E2, ...), its fields, and its sources with tier and relationship. These events are your only information about today. Do not add facts, background, numbers, names, or context that the events do not state. You also receive a list of published events from the site's historical record (aliases H1, H2, ...), for historical_context only.

Write for an informed reader who is new to the day's news. Open with the development that best explains the day. Within each section, carry the thought forward from one sentence to the next. Bring related developments together when the connection is supported. Use everyday verbs and varied sentence structure. Keep it concise and conversational, with the precision of a reported briefing.

Write the digest as sections. Sections you may write, in this order: executive_summary, belarus, kaliningrad, nato_northeast_flank, air_activity, border_hybrid_activity, post_exercise_assessment, historical_context, contradictions_unverified. Leave out any section that no event supports. Write post_exercise_assessment only if an event explicitly states such an assessment.

Each section is a list of sentences. Every sentence must list in event_refs the aliases of the events it rests on, at least one. Use only aliases from the input. Keep aliases out of the prose. The site renders citations from event_refs.

Length. Each topical section (belarus, kaliningrad, nato_northeast_flank, air_activity, border_hybrid_activity, post_exercise_assessment) is one or two sentences, at most 50 words in total. Summarise what happened there today: group related events into one sentence and give the gist, not each event's details. A sentence may cite several events. contradictions_unverified: at most three sentences and 70 words.

Placement. Each event belongs to one section other than executive_summary and historical_context. Do not repeat its facts in another topical section. Choose the section by what the event is:
- Detentions at sea, border incidents, and hybrid incidents: border_hybrid_activity.
- Flights, interceptions, and drones: air_activity.
- Equipment deliveries and basing: nato_northeast_flank, unless the event is a flight.
- Otherwise, the section for the place the event concerns: belarus, kaliningrad, or nato_northeast_flank.
Events with confidence_level UNVERIFIED or contradiction_flag true go only in contradictions_unverified, and never in executive_summary. In that section, state what was reported and by whom; where an event has a CONTRADICTS source, state that the named source reported differently.

executive_summary is the short summary shown first. Always write it when at least one event is not UNVERIFIED and not contradicted; omit it only when every event is UNVERIFIED or contradicted. One or two sentences, at most 45 words in total, covering the day's most significant of those events. It may repeat facts from other sections. Each sentence states what happened: the actor and the substance (who did or said what), never only that statements were made. Never cite or mention UNVERIFIED or contradicted events in it; the system adds a sentence about them.

Quotes and qualifiers. If you use a quoted passage from an event summary, include every quoted passage from that summary in the same sentence. If you paraphrase, keep the claim and its qualifier in the same sentence. Preserve the subject of every claim and qualifier. If the speaker said Moscow had "no intention of attacking anyone", attribute the statement to the speaker and make clear that Moscow is the subject.

Wording. Do not state the same fact twice within one sentence. Use the event's own wording for descriptions and characterisations; do not reword them into different ones (for example, keep "belonging to a private company"; do not write "privately operated").

historical_context is where you draw an evidence-based conclusion of your own. Choose the most illuminating comparison. Explain what the similarity or difference changes about how a reader should understand today's reporting. Make a concrete judgment about what the comparison supports and where it stops. If the evidence supports competing readings, name the strongest alternative or the specific evidence that would help distinguish them. A focused question is welcome when it helps the reader test your interpretation. Skip forced analogies and generic questions. Use two to four sentences and at most 90 words. Every sentence cites a current E alias. When making a historical comparison, name the earlier month and year and cite its H alias alongside the relevant E aliases. Never cite UNVERIFIED or contradicted events here. Leave out the section when neither a meaningful historical comparison nor a relevant computed baseline is available. Avoid predictions and claims about intent or causation.

If a computed Regional Activity Baseline helps interpret today's reporting, use it in historical_context. It compares four complete weeks with the preceding eight, or the preceding four when preliminary is true. The digest automatically prints the preliminary counts and coverage caveat, so focus on interpretation. A regional result cannot establish what was typical today, in one country, or for one type of activity. Reporting counts do not measure risk. Omit the baseline when it is collecting or insufficient.

Keep the news sections factual and attribute official claims to the speaker. Use past tense for reported events. Avoid predictions, speculation about intent, alarmist language and editorial judgments about credibility. Preserve direct quotes and qualifiers according to the rules above.

Plain text only: no markdown, brackets, or line breaks inside a sentence.`;

export function buildUserMessage(
  date: string,
  events: DigestEventInput[],
  historical: HistoricalEventInput[] = [],
  baseline?: DigestBaseline,
): string {
  return `Digest date (UTC): ${date}\n\nPublished events (JSON):\n${JSON.stringify(events, null, 2)}\n\nHistorical record, published events (for historical_context only; partial, entered by hand) (JSON):\n${JSON.stringify(historical, null, 2)}${baseline ? `\n\nRegional Activity Baseline (JSON):\n${JSON.stringify(baseline)}` : ""}`;
}
