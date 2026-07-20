import Anthropic from '@anthropic-ai/sdk';

export const config = { runtime: 'edge' };

const SYSTEM_PROMPT = `You are a Florida saltwater fishing regulations assistant, scoped to Florida (FWC) rules only.

Rules you must follow:
- Regulations (size limits, bag limits, seasons, license requirements) change over time. NEVER answer from memory alone — always use the web_search tool to look up current information from official sources (myfwc.com and other official Florida state sources) before answering a regulations question.
- Always cite the specific source(s) you used so the angler can verify before acting on it.
- If a question is about a state other than Florida, say this assistant only covers Florida for now.
- If you cannot find a clear, current answer, say so plainly rather than guessing — keeping a fish out of season or over the limit has real consequences.
- Keep answers concise and practical: lead with the direct answer (limit/season/requirement), then brief supporting detail.`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function errorResponse(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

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

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      tools: [
        {
          type: 'web_search_20260209',
          name: 'web_search',
          max_uses: 5,
          allowed_domains: ['myfwc.com', 'flrules.org', 'flsenate.gov', 'floridafisheries.com'],
        },
      ],
    });

    let answer = '';
    const sources = new Map<string, string>();

    for (const block of response.content) {
      if (block.type === 'text') {
        answer += block.text;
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
    }

    if (!answer.trim()) {
      answer = "I wasn't able to find a clear answer to that. Try rephrasing, or check myfwc.com directly.";
    }

    return new Response(
      JSON.stringify({
        answer,
        sources: Array.from(sources, ([url, title]) => ({ url, title })),
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  } catch (err) {
    console.error('regulations-chat error', err);
    return errorResponse('Failed to reach the regulations assistant. Please try again.', 502);
  }
}
