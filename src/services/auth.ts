import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { AuthUser } from '@/types';

const ACCOUNT_KEY = 'devsnippets.localAccount.v1';
const SESSION_KEY = 'devsnippets.localSession.v1';
const ACCOUNT_FALLBACK_KEY = 'devsnippets.localAccount.webFallback.v1';
const SESSION_FALLBACK_KEY = 'devsnippets.localSession.webFallback.v1';

type StoredAccount = AuthUser & {
  salt: string;
  passwordHash: string;
};

type StoredSession = {
  userId: string;
  token: string;
  createdAt: string;
};

async function secureGet(key: string, fallbackKey: string) {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return AsyncStorage.getItem(fallbackKey);
  }
}

async function secureSet(key: string, fallbackKey: string, value: string) {
  try {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK
    });
  } catch {
    await AsyncStorage.setItem(fallbackKey, value);
  }
}

async function secureDelete(key: string, fallbackKey: string) {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Web and some test runtimes do not provide SecureStore.
  }
  await AsyncStorage.removeItem(fallbackKey);
}

async function hashPassword(password: string, salt: string) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`
  );
}

function publicUser(account: StoredAccount): AuthUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    provider: account.provider ?? 'email',
    createdAt: account.createdAt,
    lastLoginAt: account.lastLoginAt
  };
}

async function getStoredAccount(): Promise<StoredAccount | null> {
  const raw = await secureGet(ACCOUNT_KEY, ACCOUNT_FALLBACK_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredAccount;
  } catch {
    return null;
  }
}

async function saveStoredAccount(account: StoredAccount) {
  await secureSet(ACCOUNT_KEY, ACCOUNT_FALLBACK_KEY, JSON.stringify(account));
}

async function createSession(userId: string) {
  const session: StoredSession = {
    userId,
    token: Crypto.randomUUID(),
    createdAt: new Date().toISOString()
  };
  await secureSet(SESSION_KEY, SESSION_FALLBACK_KEY, JSON.stringify(session));
  return session;
}

export async function getAuthState() {
  const [account, rawSession] = await Promise.all([
    getStoredAccount(),
    secureGet(SESSION_KEY, SESSION_FALLBACK_KEY)
  ]);

  if (!account) {
    return { user: null, hasAccount: false };
  }

  if (!rawSession) {
    return { user: null, hasAccount: true };
  }

  try {
    const session = JSON.parse(rawSession) as StoredSession;
    if (session.userId !== account.id || !session.token) {
      return { user: null, hasAccount: true };
    }
    return { user: publicUser(account), hasAccount: true };
  } catch {
    return { user: null, hasAccount: true };
  }
}

export async function signUp(name: string, email: string, password: string) {
  const existing = await getStoredAccount();
  if (existing) {
    throw new Error('A local vault already exists on this device.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const salt = Crypto.randomUUID();
  const now = new Date().toISOString();
  const account: StoredAccount = {
    id: Crypto.randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    provider: 'email',
    createdAt: now,
    lastLoginAt: now,
    salt,
    passwordHash: await hashPassword(password, salt)
  };

  await saveStoredAccount(account);
  await createSession(account.id);
  return publicUser(account);
}

export async function signIn(email: string, password: string) {
  const account = await getStoredAccount();
  if (!account) {
    throw new Error('Create a local vault before signing in.');
  }

  if (account.email !== email.trim().toLowerCase()) {
    throw new Error('No local account matches that email.');
  }

  const nextHash = await hashPassword(password, account.salt);
  if (nextHash !== account.passwordHash) {
    throw new Error('The password is incorrect.');
  }

  const updatedAccount: StoredAccount = {
    ...account,
    lastLoginAt: new Date().toISOString()
  };
  await saveStoredAccount(updatedAccount);
  await createSession(account.id);

  return publicUser(updatedAccount);
}

export async function signInWithProvider(provider: 'google' | 'apple') {
  const existing = await getStoredAccount();
  const now = new Date().toISOString();

  if (existing) {
    const updatedAccount: StoredAccount = {
      ...existing,
      provider,
      lastLoginAt: now
    };
    await saveStoredAccount(updatedAccount);
    await createSession(updatedAccount.id);
    return publicUser({ ...updatedAccount, provider });
  }

  const providerLabel = provider === 'google' ? 'Google' : 'Apple';
  const salt = Crypto.randomUUID();
  const account: StoredAccount = {
    id: Crypto.randomUUID(),
    name: `${providerLabel} Developer`,
    email: `${provider}@devsnippets.local`,
    provider,
    createdAt: now,
    lastLoginAt: now,
    salt,
    passwordHash: await hashPassword(Crypto.randomUUID(), salt)
  };

  await saveStoredAccount(account);
  await createSession(account.id);
  return publicUser(account);
}

export async function signOut() {
  await secureDelete(SESSION_KEY, SESSION_FALLBACK_KEY);
}
