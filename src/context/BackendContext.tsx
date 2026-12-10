import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, BACKEND_URLS, getApiBaseUrl, setApiBaseUrl, STORAGE_KEYS } from '../api';
import type { HealthResponse } from '../types';

interface BackendContextType {
  baseUrl: string;
  isOnline: boolean;
  isDegraded: boolean;
  health: HealthResponse | null;
  lastChecked: Date | null;
  demoMode: boolean;
  isChecking: boolean;
  setBaseUrl: (url: string) => void;
  toggleDemoMode: () => void;
  checkHealth: () => Promise<void>;
}

const BackendContext = createContext<BackendContextType | undefined>(undefined);

export const BackendProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [baseUrl, setBaseUrlState] = useState<string>(getApiBaseUrl);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [isDegraded, setIsDegraded] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const [demoMode, setDemoMode] = useState<boolean>(() => {
    const stored = window.localStorage.getItem(STORAGE_KEYS.DEMO_MODE);
    return stored === null ? true : stored === 'true'; // Default to true so tomorrow's demo works out of the box
  });

  const checkHealth = async () => {
    setIsChecking(true);
    try {
      const data = await api.getHealth();
      setHealth(data);
      setIsOnline(data.status === 'healthy' || data.status === 'degraded');
      setIsDegraded(data.status === 'degraded' || !data.database?.includes('connected'));
      setLastChecked(new Date());
    } catch {
      setIsOnline(false);
      setIsDegraded(true);
      setHealth(null);
      setLastChecked(new Date());
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 25000); // Poll health every 25 seconds
    return () => clearInterval(interval);
  }, [baseUrl]);

  const setBaseUrl = (url: string) => {
    setApiBaseUrl(url);
    setBaseUrlState(url);
    checkHealth();
  };

  const toggleDemoMode = () => {
    setDemoMode((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEYS.DEMO_MODE, String(next));
      return next;
    });
  };

  return (
    <BackendContext.Provider
      value={{
        baseUrl,
        isOnline,
        isDegraded,
        health,
        lastChecked,
        demoMode,
        isChecking,
        setBaseUrl,
        toggleDemoMode,
        checkHealth,
      }}
    >
      {children}
    </BackendContext.Provider>
  );
};

export const useBackend = () => {
  const context = useContext(BackendContext);
  if (!context) {
    throw new Error('useBackend must be used within a BackendProvider');
  }
  return context;
};
