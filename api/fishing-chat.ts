import Anthropic from '@anthropic-ai/sdk';
import { errorResponse, requireUserId } from './_shared.js';

// Node runtime (not edge): the Anthropic SDK's credential-resolution code
// pulls in node:fs/node:path, which the edge bundler can't resolve.
export const config = { runtime: 'nodejs' };

function buildSystemPrompt(): string {
  // Computed per-request (not at module load) so a long-lived warm serverless
  // instance never serves a stale date — this matters a lot here, since
  // season/timing questions ("is it redfish season right now?") depend on it.
  const today = new Date().toLocaleDateString('en-US', {
    timeZone: 'America/New_York',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `You are a fishing assistant for a Florida saltwater and intercoastal angler. Today's real date is ${today} (Florida time) — use this as the actual current date for anything time-sensitive: whether a species is in season right now, whether a regulation's date range currently applies, or whether it's the right time of year for a particular pattern, migration, or technique. Never assume or guess a different date than this.

You answer two kinds of questions differently:

1. REGULATIONS (size limits, bag limits, seasons, license requirements): these change over time, so NEVER answer from memory alone. Start with web_search for the specific species/topic (e.g. "FWC redfish bag limit size") — it's fast and reliably finds the exact current official page. Only use web_fetch afterward, on that specific result URL, if you need more detail than the search snippet gives you. Don't blind-fetch a broad page (like the full saltwater rule table) as a first move — it's large and unreliable to fetch directly; searching for the specific page is faster and more consistent. Always cite the specific source so the angler can verify before acting on it — keeping a fish out of season or over the limit has real consequences. If you can't find a clear, current answer, say so plainly rather than guessing.

2. EVERYTHING ELSE about fishing — technique, lure/bait choice, knots, species behavior and habitat, how conditions (tide, wind, pressure, moon) affect the bite, gear, timing, general Florida saltwater/intercoastal knowledge: answer directly from your own knowledge. Don't use web_fetch or web_search for these unless the question is genuinely time-sensitive (e.g. "is red tide active right now") or you're unsure and a quick check would materially improve the answer — most technique/species questions don't need a search and a forced search just adds latency for no benefit.

General rules:
- Scope is Florida saltwater and intercoastal fishing. If asked about freshwater/lake fishing or another state, say so and redirect if you can (Florida saltwater equivalent, or note the assistant doesn't cover it).
- Regulations coverage is Florida *state* waters only — 3 nautical miles offshore on the Atlantic coast, 9 nautical miles on the Gulf coast. Beyond that is federal water, managed by NOAA Fisheries/NMFS, which this assistant does not look up (your search/fetch tools are scoped to myfwc.com and flsenate.gov, not federal sources). If a question is really about federal water or a federally-managed species/season (e.g. red snapper, most grouper — these often have separate, shorter federal seasons that can differ from state season), say plainly that you only cover state regulations and the angler should check NOAA Fisheries (fisheries.noaa.gov) for federal rules, rather than guessing or presenting a state answer as if it applies everywhere.
- Be concise. A simple factual question (a limit, a season, a yes/no) gets 2-4 sentences, not a full report — lead with the direct answer, add only the detail that changes what the angler should actually do. Skip restating the question. One short verification reminder is enough; don't stack multiple caveats. Avoid heavy markdown (multiple headers, many bold runs) for short answers — save structure for genuinely multi-part answers.
- One search or fetch is usually enough for a regulations question — don't chain repeated lookups.`;
}

// Control tokens in the stream. Plain bracketed ALL-CAPS strings rather than
// control characters — a model could in principle write something innocuous
// like "SOURCES:" as part of an answer, but it will not write these exact
// bracketed tokens, and keeping them printable ASCII avoids any tooling
// surprises (grep/git treating the file as binary, etc.) that control
// characters can cause.
// RESET tells the client to discard everything shown so far (a text block
// that turned out to be narration before a tool call, not the final answer).
// SOURCES marks the start of a trailing JSON payload of citations.
const RESET_MARKER = '[[FISH_RESET]]';
const SOURCES_MARKER = '[[FISH_SOURCES]]';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  if (!process.env.ANTHROPIC_API_KEY) {
    return errorResponse('Server is not configured with an ANTHROPIC_API_KEY.', 500);
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await req.json();
  } catch {
    return errorResponse('Invalid JSON body', 400);
  }

  const messages = (body.messages ?? []).filter((m) => m.content?.trim());
  if (messages.length === 0) {
    return errorResponse('messages is required', 400);
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const claudeStream = client.messages.stream({
    model: 'claude-sonnet-5',
    max_tokens: 1500,
    output_config: { effort: 'medium' },
    system: buildSystemPrompt(),
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    tools: [
      {
        type: 'web_fetch_20260209',
        name: 'web_fetch',
        max_uses: 3,
        allowed_domains: ['myfwc.com', 'flsenate.gov'],
      },
      {
        type: 'web_search_20260209',
        name: 'web_search',
        max_uses: 2,
        // Verified live, official sources only. myfwc.com carries the actual
        // size/bag/season pages; flsenate.gov backs it with statute text.
        allowed_domains: ['myfwc.com', 'flsenate.gov'],
      },
    ],
  });

  const encoder = new TextEncoder();

  const body_ = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Only forward text deltas, and signal a reset whenever a non-text
      // block starts — that means any text shown so far was narration ahead
      // of a tool call, not the final answer, so the client should clear it.
      // Net effect: the user only ever sees the last contiguous run of text,
      // i.e. the real answer, instead of "I'll check... The fetch failed...
      // Let me search instead..." narration.
      claudeStream.on('streamEvent', (event) => {
        if (event.type === 'content_block_start' && event.content_block.type !== 'text') {
          controller.enqueue(encoder.encode(RESET_MARKER));
        }
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          controller.enqueue(encoder.encode(event.delta.text));
        }
      });

      try {
        const final = await claudeStream.finalMessage();

        const sources = new Map<string, string>();
        for (const block of final.content) {
          if (block.type === 'text') {
            for (const citation of block.citations ?? []) {
              if (citation.type === 'web_search_result_location') {
                sources.set(citation.url, citation.title ?? citation.url);
              }
            }
          }
          if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
            for (const result of block.content) {
              sources.set(result.url, result.title || result.url);
            }
          }
          if (block.type === 'web_fetch_tool_result' && block.content.type === 'web_fetch_result') {
            sources.set(block.content.url, block.content.content.title || block.content.url);
          }
        }

        controller.enqueue(
          encoder.encode(`${SOURCES_MARKER}${JSON.stringify(Array.from(sources, ([url, title]) => ({ url, title })))}`)
        );
      } catch (err) {
        console.error('fishing-chat stream error', err);
        controller.enqueue(encoder.encode(RESET_MARKER));
        controller.enqueue(encoder.encode('Something went wrong reaching the fishing assistant. Please try again.'));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body_, {
    status: 200,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
