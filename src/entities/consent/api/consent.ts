import { request } from '@/shared/api';

export type ConsentType =
  'FAMILY_CONNECT' | 'CALENDAR_INTEGRATION' | 'VOICE' | 'CLONE' | 'VOICE_CLONE' | 'AI_MEMORY';

export type Consent = { consentType: ConsentType; agreed: boolean; actedAt?: string };

export const fetchConsents = () => request<Consent[]>('/v1/consents');

export const updateConsent = (type: ConsentType, agreed: boolean) =>
  request<Consent>(`/v1/consents/${type}`, { method: 'PUT', body: { agreed } });
