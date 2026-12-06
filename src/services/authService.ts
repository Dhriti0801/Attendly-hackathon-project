
import { offlineDb } from './database';
import type { UserProfile, UserRole } from '../types/session';

let memoryAuthToken: string | null = null;
let memoryUser: UserProfile | null = null;

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  return headers;
}

export async function loginWithCredentials(params: {
  email: string;
  password: string;
  role: UserRole;
  demoQuickLogin?: boolean;
}): Promise<{ user: UserProfile; token: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error(
      `Server returned an unexpected response (${res.status}). Check your backend/API configuration.`
    );
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Authentication failed.');
  }

  memoryAuthToken = data.token;
  memoryUser = data.user;

  await offlineDb.saveUserProfile(data.user);

  return { user: data.user, token: data.token };
}

export async function restoreOfflineOrActiveUser(): Promise<UserProfile | null> {
  if (memoryUser) return memoryUser;

  const cached = await offlineDb.getActiveUserProfile();

  if (cached) {
    memoryUser = cached;
    return cached;
  }

  return null;
}

export async function logoutUser(): Promise<void> {
  memoryAuthToken = null;
  memoryUser = null;
  await offlineDb.clearActiveUser();
}

