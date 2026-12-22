import type { NotificationResponse } from 'expo-notifications';
import { router, type Href } from 'expo-router';

import { fetchNotifications, markNotificationRead, resolveDeepLink } from '@/entities/notification';
import { fetchReceivedQuestions } from '@/entities/parent-question';

let handled: string | null = null;

const text = (v: unknown) => (typeof v === 'string' && v ? v : null);

export async function openFromPush(response: NotificationResponse, onRead?: () => void) {
  const { identifier, content } = response.notification.request;
  if (handled === identifier) return;
  handled = identifier;

  const trigger = response.notification.request.trigger as { payload?: unknown } | null;
  const payload =
    trigger && typeof trigger.payload === 'object'
      ? (trigger.payload as Record<string, unknown>)
      : {};
  const data = { ...payload, ...(content.data ?? {}) } as Record<string, unknown>;
  let link = text(data.deepLink);
  let id = Number(data.notificationId) || null;

  if (!link || !id) {
    const page = await fetchNotifications().catch(() => null);
    const match = page?.items.find((n) => n.title === content.title && n.body === content.body);
    link ??= match?.deepLink ?? null;
    id ??= match?.id ?? null;
  }
  if (id)
    markNotificationRead(id)
      .then(() => onRead?.())
      .catch(() => {});
  if (!link) return;

  const received = link?.startsWith('/family/questions/')
    ? await fetchReceivedQuestions().catch(() => [])
    : [];
  router.push(resolveDeepLink(link, new Set(received.map((q) => String(q.id)))) as Href);
}
