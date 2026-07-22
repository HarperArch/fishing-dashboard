import { neon } from '@neondatabase/serverless';
import { verifyToken } from '@clerk/backend';

// Underscore-prefixed: Vercel excludes this from becoming its own route,
// but the other api/*.ts function files can still import it.

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}

/**
 * Verifies the caller's Clerk session token and returns their user id.
 * Returns a ready-to-send 401 Response instead when missing/invalid — the
 * caller only ever trusts the string case, never anything from the request
 * body/query for identity.
 */
export async function requireUserId(req: Request): Promise<string | Response> {
  const auth = req.headers.get('authorization');
  const token = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null;
  if (!token) return errorResponse('Unauthorized', 401);

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return errorResponse('Server is not configured with CLERK_SECRET_KEY.', 500);

  try {
    const payload = await verifyToken(token, { secretKey });
    return payload.sub;
  } catch {
    return errorResponse('Unauthorized', 401);
  }
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

const IMAGE_MEDIA_TYPE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export function parseImageDataUrl(dataUrl: string): { mediaType: string; extension: string; buffer: Buffer } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  const extension = match ? IMAGE_MEDIA_TYPE_EXTENSIONS[match[1]] : undefined;
  if (!match || !extension) return null;
  return { mediaType: match[1], extension, buffer: Buffer.from(match[2], 'base64') };
}
