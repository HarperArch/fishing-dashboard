import { errorResponse, getSql } from './_shared.js';

// Every one of these calls costs money or third-party quota, and sign-in alone
// doesn't cap how often someone can make them. Days roll over at midnight in
// Florida.
const LIMITS = {
  chat: { perUser: 30, everyone: 300, noun: 'questions' },
  'photo-id': { perUser: 30, everyone: 200, noun: 'photo IDs' },
} as const;

// Not a possible Clerk user id, so it can share the table with real ones.
const EVERYONE = '*';

/**
 * Counts one use against today's limits. Returns a ready-to-send error
 * Response when a limit is reached, or null when the call may go ahead.
 * Fails closed: if usage can't be counted, the paid call isn't made.
 */
export async function claimDailyUse(userId: string, kind: keyof typeof LIMITS): Promise<Response | null> {
  const { perUser, everyone, noun } = LIMITS[kind];
  let row: { user_ok: boolean; everyone_ok: boolean };
  try {
    const sql = getSql();
    // One statement, so simultaneous requests can't both take the last slot.
    // The app-wide count only moves when the user was under their own limit.
    const rows = await sql`
      with today as (
        select (now() at time zone 'America/New_York')::date as day
      ), mine as (
        insert into ai_usage (user_id, kind, day, uses)
        select ${userId}, ${kind}, day, 1 from today
        on conflict (user_id, kind, day) do update set uses = ai_usage.uses + 1
          where ai_usage.uses < ${perUser}
        returning uses
      ), total as (
        insert into ai_usage (user_id, kind, day, uses)
        select ${EVERYONE}, ${kind}, today.day, 1 from today, mine
        on conflict (user_id, kind, day) do update set uses = ai_usage.uses + 1
          where ai_usage.uses < ${everyone}
        returning uses
      )
      select exists(select 1 from mine) as user_ok, exists(select 1 from total) as everyone_ok
    `;
    row = rows[0] as typeof row;
  } catch (err) {
    console.error('daily allowance check failed', err);
    return errorResponse('This feature is unavailable right now. Please try again later.', 503);
  }

  if (!row.user_ok) {
    return errorResponse(`You've used all ${perUser} of today's ${noun}. You'll get more at midnight, Florida time.`, 429);
  }
  if (!row.everyone_ok) {
    console.warn(`app-wide daily ${kind} limit reached`);
    return errorResponse('This feature has hit its limit for today. It will be back at midnight, Florida time.', 429);
  }
  return null;
}
