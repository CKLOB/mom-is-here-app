import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import type { CartItem } from '../model/commands';

export type CartStatus = 'ADDED' | 'STOPPED' | 'FAILED';

export type CartLine = { menu: string; quantity: number; price: string };

export type CartResult = {
  status: CartStatus;
  reason?: string;
  step?: string;
  lines?: CartLine[];
};

export type CartReadiness = 'READY' | 'UNSUPPORTED' | 'NOT_INSTALLED' | 'SERVICE_OFF';

type Native = {
  isServiceEnabled(): boolean;
  isTargetInstalled(): boolean;
  isRunning(): boolean;
  openServiceSettings(): void;
  stop(): void;
  start(store: string, items: { menu: string; quantity: number }[]): Promise<CartResult>;
};

const native: Native | null =
  Platform.OS === 'android' && process.env.EXPO_PUBLIC_DEMO_BUILD === '1'
    ? requireOptionalNativeModule<Native>('DeliveryCart')
    : null;

export function deliveryCartReady(): CartReadiness {
  if (!native) return 'UNSUPPORTED';
  try {
    if (!native.isTargetInstalled()) return 'NOT_INSTALLED';
    if (!native.isServiceEnabled()) return 'SERVICE_OFF';
    return 'READY';
  } catch {
    return 'UNSUPPORTED';
  }
}

export function openDeliveryCartSettings() {
  try {
    native?.openServiceSettings();
  } catch {}
}

export async function startDeliveryCart(store: string, items: CartItem[]): Promise<CartResult> {
  if (!native) return { status: 'FAILED', reason: 'UNSUPPORTED' };
  try {
    return await native.start(
      store,
      items.map((i) => ({ menu: i.name, quantity: i.quantity })),
    );
  } catch {
    return { status: 'FAILED', reason: 'NATIVE_ERROR' };
  }
}
