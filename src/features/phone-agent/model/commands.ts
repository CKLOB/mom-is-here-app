export type OpenAppKind = 'MAP_ROUTE' | 'MAP_SEARCH' | 'TAXI' | 'TRAIN' | 'VIDEO' | 'SHOPPING';

export type TrainQuery = {
  from?: string | null;
  to?: string | null;
  date?: string | null;
  time?: string | null;
  people?: number | null;
};

type Expiring = { expiresAt: number };

export type SetAlarmCommand = Expiring & { kind: 'SET_ALARM'; at: number; label: string | null };

export type CancelAlarmCommand = Expiring & {
  kind: 'CANCEL_ALARM';
  alarmActionId: number | null;
  date: string | null;
  time: string | null;
  all: boolean;
};

export type OpenAppCommand = Expiring & {
  kind: 'OPEN_APP';
  app: OpenAppKind;
  destination: string | null;
  query: string | null;
  train: TrainQuery | null;
};

export type CallContactCommand = Expiring & { kind: 'CALL_CONTACT'; name: string };

export type AiCallCommand = Expiring & { kind: 'AI_CALL'; name: string; body: string };

export type SendSmsCommand = Expiring & { kind: 'SEND_SMS'; name: string; body: string };

export type CartItem = { name: string; quantity: number; options: string[] };

export type DeliveryCartCommand = Expiring & {
  kind: 'FILL_DELIVERY_CART';
  store: string;
  items: CartItem[];
};

export type DeviceCommand =
  | SetAlarmCommand
  | CancelAlarmCommand
  | OpenAppCommand
  | CallContactCommand
  | AiCallCommand
  | SendSmsCommand
  | DeliveryCartCommand;

const MAX_QUANTITY = 10;
const MAX_ITEMS = 5;

const APPS: readonly OpenAppKind[] = [
  'MAP_ROUTE',
  'MAP_SEARCH',
  'TAXI',
  'TRAIN',
  'VIDEO',
  'SHOPPING',
];

type Raw = Record<string, unknown>;

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

const instant = (v: unknown) => {
  const n = typeof v === 'string' ? Date.parse(v) : NaN;
  return Number.isNaN(n) ? null : n;
};

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null;

function parseItem(raw: unknown): CartItem | null {
  if (!isRaw(raw)) return null;
  const name = text(raw.name);
  const quantity = raw.quantity == null ? 1 : raw.quantity;
  if (!name || typeof quantity !== 'number' || !Number.isInteger(quantity)) return null;
  if (quantity < 1 || quantity > MAX_QUANTITY) return null;
  const options = Array.isArray(raw.options) ? raw.options.map(text).filter((o) => o != null) : [];
  return { name, quantity, options };
}

export function parseDeviceCommand(raw: unknown): DeviceCommand | null {
  if (!isRaw(raw)) return null;
  const expiresAt = instant(raw.expiresAt);
  if (expiresAt == null) return null;
  switch (raw.kind) {
    case 'SET_ALARM': {
      const at = instant(raw.at);
      return at == null ? null : { kind: 'SET_ALARM', expiresAt, at, label: text(raw.label) };
    }
    case 'CANCEL_ALARM':
      return {
        kind: 'CANCEL_ALARM',
        expiresAt,
        alarmActionId: typeof raw.alarmActionId === 'number' ? raw.alarmActionId : null,
        date: text(raw.date),
        time: text(raw.time)?.slice(0, 5) ?? null,
        all: raw.all === true,
      };
    case 'SEND_SMS':
    case 'AI_CALL': {
      const name = text(raw.name);
      const body = text(raw.body);
      return name && body ? { kind: raw.kind, expiresAt, name, body } : null;
    }
    case 'CALL_CONTACT': {
      const name = text(raw.name);
      return name ? { kind: 'CALL_CONTACT', expiresAt, name } : null;
    }
    case 'FILL_DELIVERY_CART': {
      const store = text(raw.store);
      const list = Array.isArray(raw.items) ? raw.items : [];
      const items = list.map(parseItem).filter((i) => i != null);
      if (!store || !items.length || items.length !== list.length || items.length > MAX_ITEMS)
        return null;
      return { kind: 'FILL_DELIVERY_CART', expiresAt, store, items };
    }
    case 'OPEN_APP':
      if (!APPS.includes(raw.app as OpenAppKind)) return null;
      return {
        kind: 'OPEN_APP',
        expiresAt,
        app: raw.app as OpenAppKind,
        destination: text(raw.destination),
        query: text(raw.query),
        train: isRaw(raw.train) ? (raw.train as TrainQuery) : null,
      };
    default:
      return null;
  }
}
