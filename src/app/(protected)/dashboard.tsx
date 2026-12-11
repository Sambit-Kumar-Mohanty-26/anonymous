import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { PortalButton, PortalCard, PortalMessage } from '../../components/ui/PortalCard';
import { usePortalSession } from '../../features/auth/SessionProvider';

export default function DashboardRoute() {
  const { account, status, message, busy, signOut } = usePortalSession();

  if (status === 'loading') {
    return (
      <PortalCard title="Checking access">
        <ActivityIndicator accessibilityLabel="Checking access" />
      </PortalCard>
    );
  }
  if (status !== 'authorized' || !account) return <Redirect href="/login" />;

  return (
    <PortalCard title={account.display_name ? `Welcome, ${account.display_name}` : 'Company Portal'}>
      <PortalMessage>{account.email}</PortalMessage>
      {message && <PortalMessage error>{message}</PortalMessage>}
      <PortalButton label="Sign out" disabled={busy} onPress={() => void signOut()} />
    </PortalCard>
  );
}
