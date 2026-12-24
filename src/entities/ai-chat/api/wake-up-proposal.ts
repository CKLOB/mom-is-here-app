import { request } from '@/shared/api';

import type { ChatAction } from './ai-chat';

export type WakeUpStatus = 'OPEN' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';

export type WakeUpProposal = {
  id: number;
  status: WakeUpStatus;
  text: string;
  eventTitle: string;
  eventStartAt: string;
  wakeAt: string;
  action: ChatAction | null;
};

export type AcceptWakeUpBody = { time?: string; deviceCapabilities: string[] };

export const fetchWakeUpProposal = (id: number) =>
  request<WakeUpProposal>(`/v1/wake-up-proposals/${id}`);

export const acceptWakeUpProposal = (id: number, body: AcceptWakeUpBody) =>
  request<ChatAction>(`/v1/wake-up-proposals/${id}/accept`, { method: 'POST', body });

export const declineWakeUpProposal = (id: number) =>
  request<WakeUpProposal>(`/v1/wake-up-proposals/${id}/decline`, { method: 'POST' });
