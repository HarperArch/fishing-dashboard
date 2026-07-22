import { useCallback } from 'react';
import { useAuth } from '@clerk/clerk-react';

/** Wraps fetch() to attach the current Clerk session token — every api/*.ts
 * endpoint requires it (see requireUserId in api/_shared.ts). */
export function useAuthedFetch() {
  const { getToken } = useAuth();

  return useCallback(
    async (input: string, init: RequestInit = {}) => {
      const token = await getToken();
      const headers = new Headers(init.headers);
      if (token) headers.set('authorization', `Bearer ${token}`);
      return fetch(input, { ...init, headers });
    },
    [getToken]
  );
}
