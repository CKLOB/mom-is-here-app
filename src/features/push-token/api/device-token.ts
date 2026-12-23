import { request } from '@/shared/api';

export type DevicePlatform = 'ANDROID' | 'IOS';

export const registerDeviceToken = (token: string, platform: DevicePlatform) =>
  request<void>('/v1/notifications/device-tokens', { method: 'POST', body: { token, platform } });

/** 서버는 지금 로그인한 회원의 토큰일 때만 지운다. 로그아웃 전에 불러야 한다 */
export const deleteDeviceToken = (token: string) =>
  request<void>('/v1/notifications/device-tokens', { method: 'DELETE', body: { token } });
