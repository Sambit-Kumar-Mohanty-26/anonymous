import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { PortalButton, PortalCard, PortalMessage } from '../../components/ui/PortalCard';
import { usePortalSession } from './SessionProvider';

export default function LoginScreen() {
  const { status, message, busy, signIn, signOut, retry } = usePortalSession();

  if (status === 'authorized') return <Redirect href="/dashboard" />;

  return (
    <PortalCard title="Sign in to Company Portal">
      {status === 'loading' ? (
        <>
          <ActivityIndicator accessibilityLabel="Checking access" />
          <PortalMessage>Checking access…</PortalMessage>
        </>
      ) : (
        <>
          {status === 'unconfigured' && <PortalMessage>Google sign-in is unavailable until the portal is configured.</PortalMessage>}
          {message && <PortalMessage error>{message}</PortalMessage>}
          {status === 'error' ? (
            <>
              <PortalMessage error>We couldn’t check your access. Check your connection and try again.</PortalMessage>
              <PortalButton label="Retry access check" disabled={busy} onPress={retry} />
              <PortalButton label="Sign out" disabled={busy} onPress={() => void signOut()} />
            </>
          ) : (
            <PortalButton
              label={busy ? 'Opening Google…' : 'Sign in with Google'}
              disabled={status === 'unconfigured' || busy}
              onPress={() => void signIn()}
            />
          )}
        </>
      )}
    </PortalCard>
  );
}
