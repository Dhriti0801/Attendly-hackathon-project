import { useCallback, useEffect, useState } from 'react';

const SIM_OFFLINE_KEY = 'attendly_sim_offline';

export function useNetworkStatus() {
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOfflineState] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SIM_OFFLINE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onSimChange = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setSimulatedOfflineState(Boolean(custom.detail));
    };
    window.addEventListener('attendly-sim-offline', onSimChange);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('attendly-sim-offline', onSimChange);
    };
  }, []);

  const setSimulatedOffline = useCallback((next: boolean) => {
    try {
      sessionStorage.setItem(SIM_OFFLINE_KEY, String(next));
    } catch {
      // ignore
    }
    setSimulatedOfflineState(next);
    window.dispatchEvent(new CustomEvent('attendly-sim-offline', { detail: next }));
  }, []);

  const toggleSimulatedOffline = useCallback(() => {
    setSimulatedOffline(!simulatedOffline);
  }, [simulatedOffline, setSimulatedOffline]);

  const isOnline = browserOnline && !simulatedOffline;

  return {
    isOnline,
    browserOnline,
    simulatedOffline,
    setSimulatedOffline,
    toggleSimulatedOffline,
  };
}
