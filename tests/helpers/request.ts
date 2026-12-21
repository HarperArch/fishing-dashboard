/** A request from a signed-in user. The fake Clerk treats the token as the user id. */
export function request(
  user: string | null,
  body?: unknown,
  options: { method?: string; query?: string } = {}
): Request {
  return new Request(`http://test/api/x${options.query ?? ''}`, {
    method: options.method ?? 'POST',
    headers: user ? { authorization: `Bearer ${user}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
