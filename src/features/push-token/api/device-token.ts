import { request } from '@/shared/api';

export type DevicePlatform = 'ANDROID' | 'IOS';

export const registerDeviceToken = (token: string, platform: DevicePlatform) =>
  request<void>('/v1/notifications/device-tokens', { method: 'POST', body: { token, platform } });
