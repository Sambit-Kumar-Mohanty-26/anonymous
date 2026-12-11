import {
  createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '../../lib/supabase/client';
import {
  domainDeniedMessage, getPortalAccess, type PortalAccount, signInErrorMessage, startGoogleSignIn,
} from './authService';

type SessionSnapshot = { signedIn: boolean };
type AccessResult = { snapshot: SessionSnapshot; account: PortalAccount | null; failed: boolean };
type SessionValue = {
  status: 'unconfigured' | 'loading' | 'signed-out' | 'authorized' | 'error';
  account: PortalAccount | null;
  message: string | null;
  busy: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
  reportSignInError: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null>(null);
  const [result, setResult] = useState<AccessResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [action, setAction] = useState<'sign-in' | 'sign-out' | null>(null);
  const activeAction = useRef(false);
  const reportSignInError = useCallback(() => setMessage(signInErrorMessage), []);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setSnapshot({ signedIn: session !== null });
    });

    if (Platform.OS === 'web') return () => subscription.unsubscribe();

    const updateRefresh = (state: string) => {
      if (state === 'active') {
        void client.auth.startAutoRefresh();
        setSnapshot((current) => current?.signedIn ? { signedIn: true } : current);
      } else {
        void client.auth.stopAutoRefresh();
      }
    };
    if (AppState.currentState) updateRefresh(AppState.currentState);
    const appStateSubscription = AppState.addEventListener('change', updateRefresh);
    return () => {
      subscription.unsubscribe();
      appStateSubscription.remove();
      void client.auth.stopAutoRefresh();
    };
  }, []);

  useEffect(() => {
    if (!snapshot?.signedIn || !supabase) return;
    const client = supabase;
    const controller = new AbortController();

    async function checkAccess(current: SessionSnapshot) {
      try {
        const account = await getPortalAccess(controller.signal);
        if (controller.signal.aborted) return;
        setResult({ snapshot: current, account, failed: false });
        if (!account) {
          setMessage(domainDeniedMessage);
          await client.auth.signOut({ scope: 'local' });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ snapshot: current, account: null, failed: true });
      }
    }

    void checkAccess(snapshot);
    return () => controller.abort();
  }, [snapshot]);

  async function signIn() {
    if (!supabase || activeAction.current) return;
    activeAction.current = true;
    setAction('sign-in');
    setMessage(null);
    try {
      await startGoogleSignIn();
    } catch {
      setMessage(signInErrorMessage);
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }

  async function signOut() {
    if (!supabase || activeAction.current) return;
    activeAction.current = true;
    setAction('sign-out');
    setMessage(null);
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setSnapshot({ signedIn: false });
    } catch {
      setMessage('Sign-out could not be completed. Check your connection and try again.');
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }

  const checked = result?.snapshot === snapshot ? result : null;
  const account = action === 'sign-out' ? null : checked?.account ?? null;
  let status: SessionValue['status'] = 'signed-out';
  if (!supabase) status = 'unconfigured';
  else if (!snapshot || (snapshot.signedIn && !checked) || action === 'sign-out') status = 'loading';
  else if (account) status = 'authorized';
  else if (checked?.failed) status = 'error';

  return (
    <SessionContext.Provider value={{
      status, account, message, busy: action !== null, signIn, signOut,
      retry: () => setSnapshot((current) => current && { signedIn: current.signedIn }),
      reportSignInError,
    }}>
      {children}
    </SessionContext.Provider>
  );
}

export function usePortalSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('The portal session provider is missing.');
  return context;
}
