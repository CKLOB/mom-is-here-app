import type { AlarmVoice } from '@/entities/ai-voice';
import { useStore, type MapAppId, type PhoneAgentKey } from '@/entities/demo';
import type { ChatAction, DeviceFailReason, DeviceReport } from '@/entities/ai-chat';

import { dial, findContacts, local, type ContactMatch } from '../lib/call-contact';
import {
  deliveryCartReady,
  startDeliveryCart,
  type CartReadiness,
  type CartResult,
} from '../lib/delivery-cart';
import { namedMapApp, openApp } from '../lib/open-app';
import { sendSms, type SmsResult } from '../lib/send-sms';
import { removeAlarms, setAlarm, type CancelAlarmResult } from './alarm';
import { hasContactsPermission, isPhoneAgentOn, type ContactKey } from './capabilities';
import {
  parseDeviceCommand,
  type DeliveryCartCommand,
  type DeviceCommand,
  type OpenAppCommand,
  type TrainQuery,
} from './commands';
import { claim, ledgerReady } from './ledger';
import { onReported, report, reportOnce } from './report';

export type Prompter = {
  pickPerson: (people: ContactMatch[], purpose: ContactKey) => Promise<ContactMatch | null>;
  reviewSms: (to: ContactMatch, body: string) => Promise<string | null>;
  confirmCall: (to: ContactMatch) => Promise<boolean>;
  pickMap: () => Promise<MapAppId | null>;
  confirmCart: (cmd: DeliveryCartCommand) => Promise<boolean>;
  needSetting: (key: PhoneAgentKey) => void;
  needAlarm: () => void;
  needCart: (ready: CartReadiness) => void;
  cartDone: (result: CartResult) => void;
  formatTrain: (t: TrainQuery) => string;
  alarmTitle: () => string;
  finished: (end: {
    expired?: boolean;
    copied?: boolean;
    quiet?: boolean;
    numberUnsent?: boolean;
    action?: ChatAction | null;
  }) => void;
};

type Outcome = { report: DeviceReport; quiet?: boolean; copied?: boolean };

type Job = { actionId: number; command: DeviceCommand; voice?: AlarmVoice; said?: string };

const jobs: Job[] = [];
let prompter: Prompter | null = null;
let draining = false;

const isExpired = (c: DeviceCommand) => Date.now() > c.expiresAt;

const SUCCESS: Outcome = { report: { result: 'SUCCESS' } };
const REJECTED: Outcome = { report: { result: 'REJECTED' } };
const failed = (reason?: DeviceFailReason): Outcome => ({ report: { result: 'FAILED', reason } });
const denied: Outcome = { report: { result: 'NO_PERMISSION' }, quiet: true };

const ALARM_REASON: Partial<Record<CancelAlarmResult, DeviceFailReason>> = {
  NOT_FOUND: 'ALARM_NOT_FOUND',
  MANY: 'MANY_ALARMS',
};

const CART_REASON: Record<string, DeviceFailReason> = {
  STORE_NOT_FOUND: 'STORE_NOT_FOUND',
  MENU_NOT_FOUND: 'MENU_NOT_FOUND',
  SOLD_OUT: 'SOLD_OUT',
  OPTIONS_REQUIRED: 'OPTION_REQUIRED',
  OTHER_STORE_CART: 'OTHER_STORE_IN_CART',
  NOT_INSTALLED: 'APP_NOT_INSTALLED',
};

const SMS_OUTCOME: Record<SmsResult, Outcome> = {
  SENT: SUCCESS,
  CANCELLED: REJECTED,
  UNKNOWN: { report: { result: 'UNKNOWN' } },
  NO_SIM: failed('NO_SIM'),
  FAILED: failed(),
};

async function contactAllowed(key: ContactKey) {
  return isPhoneAgentOn(key) && (await hasContactsPermission());
}

const CONTACT_KEY = { SEND_SMS: 'sms', CALL_CONTACT: 'call', AI_CALL: 'aiCall' } as const;

async function runContact(
  cmd: Extract<DeviceCommand, { kind: keyof typeof CONTACT_KEY }>,
  p: Prompter,
): Promise<Outcome | null> {
  const key = CONTACT_KEY[cmd.kind];
  const refuse = () => {
    p.needSetting(key);
    return denied;
  };
  if (!(await contactAllowed(key))) return refuse();
  const { matches, blocked } = await findContacts(cmd.name);
  if (!matches.length) return failed(blocked ? 'NUMBER_BLOCKED' : 'CONTACT_NOT_FOUND');
  const to = matches.length === 1 ? matches[0] : await p.pickPerson(matches, key);
  if (!to) return REJECTED;
  if (cmd.kind === 'SEND_SMS') {
    const body = await p.reviewSms(to, cmd.body);
    if (body == null) return REJECTED;
    if (!(await contactAllowed(key))) return refuse();
    if (isExpired(cmd)) return null;
    return SMS_OUTCOME[await sendSms(to.number, body)];
  }
  if (cmd.kind === 'AI_CALL') {
    if (!(await contactAllowed(key))) return refuse();
    if (isExpired(cmd)) return null;
    return { report: { result: 'SUCCESS', phoneNumber: local(to.number) } };
  }
  if (!(await p.confirmCall(to))) return REJECTED;
  if (!(await contactAllowed(key))) return refuse();
  if (isExpired(cmd)) return null;
  await dial(to.number);
  return SUCCESS;
}

async function runOpenApp(
  cmd: OpenAppCommand,
  p: Prompter,
  said?: string,
): Promise<Outcome | null> {
  if (!isPhoneAgentOn('openApp')) {
    p.needSetting('openApp');
    return denied;
  }
  const isMap = cmd.app === 'MAP_ROUTE' || cmd.app === 'MAP_SEARCH';
  let map = namedMapApp(said) ?? useStore.getState().mapApp;
  if (isMap && !map) {
    map = await p.pickMap();
    if (!map) return REJECTED;
    useStore.getState().set({ mapApp: map });
    if (isExpired(cmd)) return null;
  }
  const opened = await openApp(cmd, map ?? 'google', p.formatTrain);
  return opened.ok ? { ...SUCCESS, copied: opened.copied } : failed('APP_NOT_INSTALLED');
}

async function runCart(cmd: DeliveryCartCommand, p: Prompter): Promise<Outcome | null> {
  const refusal = (): Outcome | null => {
    if (!isPhoneAgentOn('deliveryCart')) {
      p.needSetting('deliveryCart');
      return denied;
    }
    const ready = deliveryCartReady();
    if (ready === 'READY') return null;
    p.needCart(ready);
    if (ready === 'SERVICE_OFF') return denied;
    return { ...failed(ready === 'NOT_INSTALLED' ? 'APP_NOT_INSTALLED' : undefined), quiet: true };
  };
  const before = refusal();
  if (before) return before;
  if (cmd.items.some((i) => i.options.length)) return failed('OPTION_REQUIRED');
  if (!(await p.confirmCart(cmd))) return REJECTED;
  const after = refusal();
  if (after) return after;
  if (isExpired(cmd)) return null;
  const r = await startDeliveryCart(cmd.store, cmd.items);
  p.cartDone(r);
  if (r.status === 'ADDED') return { ...SUCCESS, quiet: true };
  if (r.reason === 'SERVICE_OFF') return denied;
  const reason = r.status === 'STOPPED' ? 'STOPPED' : CART_REASON[r.reason ?? ''];
  return { ...failed(reason), quiet: true };
}

async function execute(
  { actionId, command, voice, said }: Job,
  p: Prompter,
): Promise<Outcome | null> {
  if (isExpired(command)) return null;
  switch (command.kind) {
    case 'SET_ALARM': {
      const r = await setAlarm(command, actionId, p.alarmTitle(), voice);
      if (r === 'SCHEDULED') return SUCCESS;
      if (r === 'FAILED') return failed();
      p.needAlarm();
      return denied;
    }
    case 'CANCEL_ALARM': {
      const r = await removeAlarms(command);
      return r === 'CANCELLED' ? SUCCESS : failed(ALARM_REASON[r]);
    }
    case 'SEND_SMS':
    case 'CALL_CONTACT':
    case 'AI_CALL':
      return runContact(command, p);
    case 'OPEN_APP':
      return runOpenApp(command, p, said);
    case 'FILL_DELIVERY_CART':
      return runCart(command, p);
  }
}

async function finish(job: Job, outcome: Outcome | null, p: Prompter) {
  if (!outcome) return p.finished({ expired: true });
  const withNumber = 'phoneNumber' in outcome.report;
  const action = withNumber
    ? await reportOnce(
        job.actionId,
        outcome.report,
        () => !isExpired(job.command) && isPhoneAgentOn('aiCall'),
      )
    : await report(job.actionId, outcome.report);
  p.finished({
    action,
    quiet: outcome.quiet,
    copied: outcome.copied,
    numberUnsent: withNumber && !action,
  });
}

async function drain() {
  if (draining) return;
  draining = true;
  try {
    while (prompter && jobs.length) {
      const job = jobs.shift()!;
      const outcome = await execute(job, prompter).catch(() => failed());
      if (prompter) void finish(job, outcome, prompter);
    }
  } finally {
    draining = false;
  }
}

export function setPrompter(next: Prompter | null) {
  prompter = next;
  if (next) void drain();
  else jobs.length = 0;
}

export async function runDeviceAction(
  action: { actionId?: number | null; device?: unknown },
  {
    voice,
    said,
    onDone,
  }: { voice?: AlarmVoice; said?: string; onDone?: (actionId: number) => void } = {},
) {
  const { actionId, device } = action;
  if (actionId == null || device == null) return;
  await ledgerReady();
  if (!claim(actionId)) return;
  if (onDone) onReported(actionId, onDone);
  const command = parseDeviceCommand(device);
  if (!command) {
    await report(actionId, { result: 'FAILED' });
    return;
  }
  jobs.push({ actionId, command, voice, said });
  void drain();
}

export const runDeviceActions = (actions?: ChatAction[], voice?: AlarmVoice, said?: string) =>
  actions?.forEach(
    (a) => a.status === 'WAITING_DEVICE' && void runDeviceAction(a, { voice, said }),
  );
