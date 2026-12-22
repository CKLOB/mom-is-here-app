import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type Tokens = { accessToken: string; refreshToken: string };

const KEY = 'auth.tokens';
const isWeb = Platform.OS === 'web';
const SECURE = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

let cache: Tokens | null = null;
let loaded = false;

const read = () => (isWeb ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));
const write = (v: string) =>
  isWeb ? AsyncStorage.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v, SECURE);
const remove = () => (isWeb ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));

export async function getTokens(): Promise<Tokens | null> {
  if (loaded) return cache;
  let raw: string | null;
  try {
    raw = await read();
  } catch {
    return null;
  }
  try {
    cache = raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    cache = null;
  }
  loaded = true;
  if (raw && !isWeb) write(raw).catch(() => {});
  return cache;
}

export async function setTokens(tokens: Tokens): Promise<void> {
  cache = tokens;
  loaded = true;
  await write(JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  cache = null;
  loaded = true;
  await remove();
}
