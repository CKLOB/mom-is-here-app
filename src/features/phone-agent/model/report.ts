import { reportDeviceResult, type ChatAction, type DeviceReport } from '@/entities/ai-chat';
import { ApiError } from '@/shared/api';

import { dropReport, keepReport, ledgerReady, useLedger } from './ledger';

const RETRY_MS = [1500, 5000];

const listeners = new Map<number, (actionId: number) => void>();
const sending = new Map<number, Promise<ChatAction | null>>();

export const onReported = (actionId: number, listener: (actionId: number) => void) =>
  listeners.set(actionId, listener);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const settled = (actionId: number) => {
  dropReport(actionId);
  const listener = listeners.get(actionId);
  listeners.delete(actionId);
  return listener;
};

async function deliver(
  actionId: number,
  report: DeviceReport,
  keepTrying?: () => boolean,
): Promise<ChatAction | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      const action = await reportDeviceResult(actionId, report);
      settled(actionId)?.(actionId);
      return action;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 400 || e.status === 404)) {
        settled(actionId);
        return null;
      }
      if (!keepTrying && attempt >= RETRY_MS.length) return null;
      await wait(RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)]);
      if (keepTrying && !keepTrying()) {
        listeners.delete(actionId);
        return null;
      }
    }
  }
}

function send(actionId: number, report: DeviceReport) {
  const running = sending.get(actionId);
  if (running) return running;
  const next = deliver(actionId, report).finally(() => sending.delete(actionId));
  sending.set(actionId, next);
  return next;
}

export function report(actionId: number, result: DeviceReport) {
  keepReport(actionId, result);
  return send(actionId, result);
}

export const reportOnce = (actionId: number, result: DeviceReport, keepTrying: () => boolean) =>
  deliver(actionId, result, keepTrying);

export async function flushReports() {
  await ledgerReady();
  const unsent = Object.entries(useLedger.getState().unsent);
  const sent = await Promise.all(unsent.map(([id, r]) => send(Number(id), r)));
  return sent.some((a) => a != null);
}
