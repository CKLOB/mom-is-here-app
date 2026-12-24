export type OpenAppKind = 'MAP_ROUTE' | 'MAP_SEARCH' | 'TAXI' | 'TRAIN' | 'VIDEO' | 'SHOPPING';

export type TrainQuery = {
  from?: string | null;
  to?: string | null;
  date?: string | null;
  time?: string | null;
  people?: number | null;
};

export type OpenAppCommand = {
  kind: 'OPEN_APP';
  app: OpenAppKind;
  destination?: string | null;
  query?: string | null;
  train?: TrainQuery | null;
};

export type CallContactCommand = { kind: 'CALL_CONTACT'; name: string };

export type SendSmsCommand = { kind: 'SEND_SMS'; name: string; body: string };

export type DeliveryCartCommand = {
  kind: 'FILL_DELIVERY_CART';
  store: string;
  menu: string;
  quantity: number;
};

export type DeviceCommand =
  OpenAppCommand | CallContactCommand | SendSmsCommand | DeliveryCartCommand;

const MAX_QUANTITY = 9;

const APPS: readonly OpenAppKind[] = [
  'MAP_ROUTE',
  'MAP_SEARCH',
  'TAXI',
  'TRAIN',
  'VIDEO',
  'SHOPPING',
];

export function parseDeviceCommand(raw: unknown): DeviceCommand | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const d = raw as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  if (d.kind === 'SEND_SMS') {
    const name = text(d.name);
    const body = text(d.body) ?? text(d.message);
    return name && body ? { kind: 'SEND_SMS', name, body } : null;
  }
  if (d.kind === 'FILL_DELIVERY_CART') {
    const store = text(d.store);
    const menu = text(d.menu);
    const q = typeof d.quantity === 'number' ? Math.round(d.quantity) : 1;
    if (!store || !menu || q < 1 || q > MAX_QUANTITY) return null;
    return { kind: 'FILL_DELIVERY_CART', store, menu, quantity: q };
  }
  if (d.kind === 'CALL_CONTACT') {
    const name = text(d.name);
    return name ? { kind: 'CALL_CONTACT', name } : null;
  }
  if (d.kind === 'OPEN_APP' && APPS.includes(d.app as OpenAppKind)) {
    return {
      kind: 'OPEN_APP',
      app: d.app as OpenAppKind,
      destination: text(d.destination),
      query: text(d.query),
      train: typeof d.train === 'object' && d.train !== null ? (d.train as TrainQuery) : null,
    };
  }
  return null;
}
