import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { AppPreferences } from '@/types';

const PREFERENCES_KEY = 'devsnippets.preferences.v1';
const AI_API_KEY = 'devsnippets.aiApiKey';
const AI_API_KEY_FALLBACK = 'devsnippets.aiApiKey.webFallback';

export const defaultPreferences: AppPreferences = {
  theme: 'system',
  defaultLanguage: 'TypeScript',
  aiEndpoint: 'https://api.openai.com/v1/chat/completions',
  aiModel: 'gpt-4o-mini'
};

export async function getPreferences(): Promise<AppPreferences> {
  const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (!raw) {
    return defaultPreferences;
  }

  try {
    return { ...defaultPreferences, ...JSON.parse(raw) };
  } catch {
    return defaultPreferences;
  }
}

export async function savePreferences(preferences: AppPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function getApiKey() {
  try {
    return await SecureStore.getItemAsync(AI_API_KEY);
  } catch {
    return AsyncStorage.getItem(AI_API_KEY_FALLBACK);
  }
}

export async function saveApiKey(key: string) {
  const trimmed = key.trim();
  if (!trimmed) {
    await deleteApiKey();
    return;
  }

  try {
    await SecureStore.setItemAsync(AI_API_KEY, trimmed, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK
    });
  } catch {
    await AsyncStorage.setItem(AI_API_KEY_FALLBACK, trimmed);
  }
}

export async function deleteApiKey() {
  try {
    await SecureStore.deleteItemAsync(AI_API_KEY);
  } catch {
    // SecureStore can be unavailable on unsupported runtimes. Settings handles the visible state.
  }
  await AsyncStorage.removeItem(AI_API_KEY_FALLBACK);
}
