import type { SupportedStorage } from '@supabase/supabase-js';

// Supabase uses browser storage when available and falls back to memory during rendering.
export const authStorage: SupportedStorage | undefined = undefined;

export function prepareAuthCrypto() {
  if (!globalThis.crypto?.getRandomValues || !globalThis.crypto.subtle?.digest) {
    throw new Error('Google sign-in requires HTTPS or localhost.');
  }
}
