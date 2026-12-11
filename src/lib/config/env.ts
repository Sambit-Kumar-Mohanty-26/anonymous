const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function isSupportedUrl(value: string) {
  try {
    const parsed = new URL(value);
    const local = ['localhost', '127.0.0.1', '[::1]', '10.0.2.2'].includes(parsed.hostname);
    return !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
      parsed.pathname === '/' && (parsed.protocol === 'https:' || (local && parsed.protocol === 'http:'));
  } catch {
    return false;
  }
}

export const supabaseConfig = url && key?.startsWith('sb_publishable_') && isSupportedUrl(url)
  ? { url, key }
  : null;
