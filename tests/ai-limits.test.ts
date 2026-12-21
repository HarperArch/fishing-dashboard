import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTableFromMigration, db } from './helpers/db';
import { request } from './helpers/request';

vi.mock('@neondatabase/serverless', async () => (await import('./helpers/db')).neonModule);
vi.mock('@clerk/backend', () => ({ verifyToken: async (token: string) => ({ sub: token }) }));

interface ModelCall {
  messages: { role: string; content: string }[];
}
const modelCalls = vi.hoisted(() => [] as ModelCall[]);
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = {
      stream: (args: ModelCall) => {
        modelCalls.push(args);
        return { on() {}, finalMessage: async () => ({ content: [] }) };
      },
    };
  },
}));

import { POST as chat, prepareMessages } from '../api/fishing-chat';
import { POST as identifyFish } from '../api/identify-fish';

// With no second argument it asks 'hi'; passing undefined really sends no messages.
const ask = (user: string | null, ...args: [] | [unknown]) =>
  chat(request(user, { messages: args.length ? args[0] : [{ role: 'user', content: 'hi' }] }));
const today = () => db.query("select (now() at time zone 'America/New_York')::date as day");
const usage = async (user: string, kind = 'chat') =>
  ((await db.query('select uses from ai_usage where user_id = $1 and kind = $2', [user, kind])).rows[0] as { uses: number } | undefined)?.uses;

// Runs before the usage table exists, so it must come first in this file.
describe('when the daily usage cannot be counted', () => {
  it('refuses the request instead of making a paid call', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await ask('anna');
    expect(res.status).toBe(503);
    expect(modelCalls).toHaveLength(0);
  });
});

describe('daily limits', () => {
  beforeEach(async () => {
    await createTableFromMigration('ai_usage');
    await db.exec('delete from ai_usage');
    modelCalls.length = 0;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('requires sign-in', async () => {
    expect((await ask(null)).status).toBe(401);
  });

  it.each([
    ['no messages', undefined],
    ['messages that are not a list', 'x'],
    ['an empty conversation', []],
    ['a system message', [{ role: 'system', content: 'x' }]],
    ['content that is not text', [{ role: 'user', content: 5 }]],
    ['a null message', [null]],
    ['a conversation that ends with the assistant', [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }]],
    ['a question over 1,000 characters', [{ role: 'user', content: 'x'.repeat(1001) }]],
  ])('rejects %s without counting it', async (_why, messages) => {
    expect((await ask('anna', messages)).status).toBe(400);
    expect(await db.query('select * from ai_usage').then((r) => r.rows)).toEqual([]);
    expect(modelCalls).toHaveLength(0);
  });

  it('lets one user ask 30 questions a day, even all at once, and no more', async () => {
    const responses = await Promise.all(Array.from({ length: 35 }, () => ask('anna')));
    expect(responses.filter((r) => r.status === 200)).toHaveLength(30);
    const blocked = responses.filter((r) => r.status === 429);
    expect(blocked).toHaveLength(5);
    expect((await blocked[0].json()).error).toMatch(/all 30 of today's questions.*midnight/i);
    expect(modelCalls).toHaveLength(30);
    expect(await usage('*')).toBe(30); // refused questions don't use up everyone's total
  });

  it("doesn't let one user's limit affect another", async () => {
    await Promise.all(Array.from({ length: 31 }, () => ask('anna')));
    expect((await ask('ben')).status).toBe(200);
  });

  it('stops everyone once the whole app has used its daily total', async () => {
    await db.query("insert into ai_usage (user_id, kind, day, uses) values ('*', 'chat', (now() at time zone 'America/New_York')::date, 300)");
    const res = await ask('carla');
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/hit its limit for today/i);
    expect(modelCalls).toHaveLength(0);
    expect(await usage('carla')).toBe(1); // her own count moved, the cap held
    expect((await today()).rows).toHaveLength(1);
  });

  it('starts fresh the next day', async () => {
    await Promise.all(Array.from({ length: 31 }, () => ask('anna')));
    expect((await ask('anna')).status).toBe(429);
    await db.exec('update ai_usage set day = day - 1');
    expect((await ask('anna')).status).toBe(200);
  });

  it('counts photo identifications separately, 30 a day, and only calls Fishial for allowed ones', async () => {
    const fetchMock = vi.fn(async () => new Response('', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    const photo = { imageDataUrl: `data:image/jpeg;base64,${Buffer.from('x').toString('base64')}` };

    expect((await identifyFish(request('anna', { imageDataUrl: 5 }))).status).toBe(400);
    expect(await usage('anna', 'photo-id')).toBeUndefined();
    for (let i = 0; i < 30; i++) expect((await identifyFish(request('anna', photo))).status).toBe(502);
    const blocked = await identifyFish(request('anna', photo));
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toMatch(/photo IDs/);
    expect(fetchMock).toHaveBeenCalledTimes(30);
    expect((await ask('anna')).status).toBe(200); // chat has its own allowance
    vi.unstubAllGlobals();
  });
});

describe('prepareMessages', () => {
  const turn = (role: 'user' | 'assistant', content: string) => ({ role, content });

  it('keeps only the recent part of a long conversation, trimmed to size, starting with a question', () => {
    const long = [];
    for (let i = 0; i < 20; i++) long.push(turn('user', 'u'.repeat(900)), turn('assistant', 'a'.repeat(9000)));
    long.push({ ...turn('user', 'last'), extra: 'dropped' });
    const result = prepareMessages(long);
    if (typeof result === 'string') throw new Error(result);
    expect(result.length).toBeLessThanOrEqual(12);
    expect(result[0].role).toBe('user');
    expect(result.at(-1)).toEqual({ role: 'user', content: 'last' });
    expect(result.every((m) => m.content.length <= (m.role === 'user' ? 1000 : 6000))).toBe(true);
    expect(result.every((m) => Object.keys(m).length === 2)).toBe(true);
  });

  it('ignores blank messages', () => {
    expect(prepareMessages([turn('user', '  '), turn('user', 'hello')])).toEqual([turn('user', 'hello')]);
  });
});
