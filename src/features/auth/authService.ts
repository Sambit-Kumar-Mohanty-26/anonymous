import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { supabase } from '../../lib/supabase/client';
import { prepareAuthCrypto } from '../../lib/supabase/storage';

export const domainDeniedMessage = 'Access restricted. Please login using your official domain email.';
export const signInErrorMessage = 'Google sign-in could not be completed. Please try again.';

export type PortalAccount = {
  email: string;
  display_name: string | null;
};

let lastExchange: { code: string; result: Promise<void> } | undefined;

function callbackUrl() {
  if (Platform.OS === 'web') return new URL('/auth/callback', window.location.origin).href;

  const scheme = Constants.expoConfig?.scheme;
  if (typeof scheme !== 'string') throw new Error('Missing app link scheme.');
  return Linking.createURL('auth/callback', { scheme });
}

export async function finishGoogleSignIn(value: string) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const expected = new URL(callbackUrl());
  const url = new URL(value);
  if (url.protocol !== expected.protocol || url.host !== expected.host ||
      url.pathname !== expected.pathname || url.username || url.password || url.hash) {
    throw new Error('Unexpected OAuth callback.');
  }

  const codes = url.searchParams.getAll('code');
  if (codes.length !== 1 || !codes[0] || url.searchParams.has('error') || url.searchParams.has('error_code')) {
    throw new Error('Missing valid OAuth authorization code.');
  }

  const code = codes[0];
  if (lastExchange?.code === code) return lastExchange.result;

  const result = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
    if (error) throw error;
  });
  lastExchange = { code, result };
  return result;
}

export async function startGoogleSignIn() {
  if (!supabase) throw new Error('Supabase is not configured.');
  prepareAuthCrypto();
  lastExchange = undefined;

  const redirectTo = callbackUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  if (new URL(data.url).searchParams.get('code_challenge_method') !== 's256') {
    throw new Error('The OAuth request did not contain a SHA-256 PKCE challenge.');
  }

  if (Platform.OS === 'web') {
    window.location.assign(data.url);
    return;
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success') await finishGoogleSignIn(result.url);
}

export async function getPortalAccess(signal: AbortSignal) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_portal_access')
    .abortSignal(signal)
    .maybeSingle()
    .overrideTypes<PortalAccount, { merge: false }>();

  if (error) throw error;
  return data;
}
