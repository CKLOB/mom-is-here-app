import { Redirect, useLocalSearchParams } from 'expo-router';

import { InviteLandingPage } from '@/pages/invite-landing';

export default function InviteRoute() {
  const { who, type } = useLocalSearchParams<{ who: string; type?: string }>();
  if (who === 'dad' || who === 'mom') return <InviteLandingPage />;
  if (type === 'parent')
    return <Redirect href={{ pathname: '/invite/[who]', params: { who: 'dad', code: who } }} />;
  return (
    <Redirect
      href={{
        pathname: '/invite/friend',
        params: type === 'sibling' ? { code: who, type } : { code: who },
      }}
    />
  );
}
