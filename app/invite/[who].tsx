import { Redirect, useLocalSearchParams } from 'expo-router';

import { InviteLandingPage } from '@/pages/invite-landing';

/**
 * `/invite/dad`·`/invite/mom`은 부모님 초대 화면(`?code=`로 코드 전달).
 * 그 밖의 값은 공유 링크 `https://…/invite/{코드}`로 들어온 초대 코드로 보고,
 * `?type=`에 따라 부모님·친구 화면으로 보낸다.
 */
export default function InviteRoute() {
  const { who, type } = useLocalSearchParams<{ who: string; type?: string }>();
  if (who === 'dad' || who === 'mom') return <InviteLandingPage />;
  if (type === 'parent')
    return <Redirect href={{ pathname: '/invite/[who]', params: { who: 'dad', code: who } }} />;
  return <Redirect href={{ pathname: '/invite/friend', params: { code: who } }} />;
}
