import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type Tokens = { accessToken: string; refreshToken: string };

const KEY = 'auth.tokens';
const isWeb = Platform.OS === 'web';

let cache: Tokens | null = null;
let loaded = false;

// 네이티브는 Keychain/Keystore(SecureStore), 웹은 SecureStore가 없어 AsyncStorage로 대신한다
const read = () => (isWeb ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));
const write = (v: string) =>
  isWeb ? AsyncStorage.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v);
const remove = () => (isWeb ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));

export async function getTokens(): Promise<Tokens | null> {
  if (loaded) return cache;
  try {
    const raw = await read();
    cache = raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    cache = null;
  }
  loaded = true;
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
