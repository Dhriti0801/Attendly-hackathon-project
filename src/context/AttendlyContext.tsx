import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  getAuthToken,
  loginWithCredentials,
  logoutUser,
  restoreOfflineOrActiveUser,
} from '../services/authService';
import { offlineDb } from '../services/database';
import {
  fetchAttendanceWithCache,
  fetchSessionsWithCache,
  syncPendingRecords,
  type SyncBatchSummary,
} from '../services/syncService';
import type { AttendanceRecord } from '../types/attendance';
import type { AttendanceSession, UserProfile, UserRole } from '../types/session';

interface AttendlyContextValue {
  user: UserProfile | null;
  authReady: boolean;
  hasLiveServerToken: boolean;
  sessions: AttendanceSession[];
  activeSession: AttendanceSession | null;
  attendanceRecords: AttendanceRecord[];
  pendingCount: number;
  lastSyncAt: number | null;
  isSyncing: boolean;
  lastSyncBanner: string | null;
  isOnline: boolean;
  browserOnline: boolean;
  simulatedOffline: boolean;
  toggleSimulatedOffline: () => void;
  login: (params: {
    email: string;
    password: string;
    role: UserRole;
    demoQuickLogin?: boolean;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  runSyncNow: (mode?: 'auto' | 'manual') => Promise<SyncBatchSummary>;
  clearSyncBanner: () => void;
}

const AttendlyContext = createContext<AttendlyContextValue | null>(null);

export const AttendlyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncBanner, setLastSyncBanner] = useState<string | null>(null);

  const { isOnline, browserOnline, simulatedOffline, toggleSimulatedOffline } = useNetworkStatus();
  const prevOnlineRef = useRef<boolean>(isOnline);

  const refreshData = useCallback(async () => {
    const [loadedSessions, loadedAttendance, metaLastSync] = await Promise.all([
      fetchSessionsWithCache(isOnline),
      fetchAttendanceWithCache(isOnline),
      offlineDb.getMeta<number>('lastSyncAt'),
    ]);
    setSessions(loadedSessions);
    setAttendanceRecords(loadedAttendance);
    if (metaLastSync) setLastSyncAt(metaLastSync);
  }, [isOnline]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const restored = await restoreOfflineOrActiveUser();
      if (!mounted) return;
      setUser(restored);
      setAuthReady(true);
      if (restored) {
        await refreshData();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshData]);

  const runSyncNow = useCallback(
    async (mode: 'auto' | 'manual' = 'manual'): Promise<SyncBatchSummary> => {
      setIsSyncing(true);
      try {
        const summary = await syncPendingRecords(isOnline, mode);
        await refreshData();
        if (summary.attempted > 0) {
          setLastSyncBanner(summary.message);
        }
        return summary;
      } finally {
        setIsSyncing(false);
      }
    },
    [isOnline, refreshData]
  );

  // Automatic synchronization when connectivity returns
  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = isOnline;
    if (!wasOnline && isOnline && user) {
      runSyncNow('auto');
    }
  }, [isOnline, user, runSyncNow]);

  const login = useCallback(
    async (params: {
      email: string;
      password: string;
      role: UserRole;
      demoQuickLogin?: boolean;
    }) => {
      const { user: signedInUser } = await loginWithCredentials(params);
      setUser(signedInUser);
      await refreshData();
      return signedInUser;
    },
    [refreshData]
  );

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setSessions([]);
    setAttendanceRecords([]);
  }, []);

  const activeSession = sessions.find((s) => s.status === 'active') || null;
  const pendingCount = attendanceRecords.filter(
    (r) => r.syncStatus === 'pending' || r.syncStatus === 'failed'
  ).length;

  return (
    <AttendlyContext.Provider
      value={{
        user,
        authReady,
        hasLiveServerToken: Boolean(getAuthToken()),
        sessions,
        activeSession,
        attendanceRecords,
        pendingCount,
        lastSyncAt,
        isSyncing,
        lastSyncBanner,
        isOnline,
        browserOnline,
        simulatedOffline,
        toggleSimulatedOffline,
        login,
        logout,
        refreshData,
        runSyncNow,
        clearSyncBanner: () => setLastSyncBanner(null),
      }}
    >
      {children}
    </AttendlyContext.Provider>
  );
};

export function useAttendly() {
  const ctx = useContext(AttendlyContext);
  if (!ctx) throw new Error('useAttendly must be used inside AttendlyProvider');
  return ctx;
}
