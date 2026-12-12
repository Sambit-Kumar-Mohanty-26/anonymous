import { useLinkingURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Platform } from 'react-native';

import { PortalCard } from '../../components/ui/PortalCard';
import { finishGoogleSignIn } from '../../features/auth/authService';
import { usePortalSession } from '../../features/auth/SessionProvider';
import { supabase } from '../../lib/supabase/client';

export default function AuthCallbackRoute() {
  const router = useRouter();
  const nativeUrl = useLinkingURL();
  const { reportSignInError } = usePortalSession();

  useEffect(() => {
    let mounted = true;
    const url = Platform.OS === 'web' ? window.location.href : nativeUrl;

    async function complete() {
      try {
        if (supabase && url) await finishGoogleSignIn(url);
      } catch (error) {
        if (mounted) reportSignInError(error);
      } finally {
        if (mounted) router.replace('/login');
      }
    }

    void complete();
    return () => { mounted = false; };
  }, [nativeUrl, reportSignInError, router]);

  return (
    <PortalCard title="Finishing sign-in">
      <ActivityIndicator accessibilityLabel="Completing Google sign-in" />
    </PortalCard>
  );
}
