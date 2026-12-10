import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, STORAGE_KEYS } from '../api';
import { DEMO_USER_PROFILES } from '../data/demoData';
import type { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  loginDemoDriver: (driverId?: string) => void;
  logout: () => Promise<void>;
  switchDemoRole: (roleKey: 'driver' | 'hospital' | 'police' | 'admin') => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const token = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const cached = window.localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    if (token && cached) {
      try {
        return JSON.parse(cached);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(() => {
    return !window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) && !!window.localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
  });

  const refreshProfile = async () => {
    const token = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!token) {
      setUser(null);
      return;
    }

    try {
      const profile = await api.getProfile();
      setUser(profile);
      window.localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
    } catch {
      if (!window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)) {
        window.localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
        setUser(null);
      }
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.login(username, password);
      window.localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.access);
      window.localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh);

      // Fetch or use user details from response
      const profile: UserProfile = {
        id: response.user.id,
        username: response.user.username,
        email: response.user.email || `${response.user.username}@sertos.local`,
        role: response.user.role,
        phone_number: response.user.phone_number || '',
        badge_or_employee_id: response.user.badge_or_employee_id || `EMP-${response.user.id}`,
        is_verified: response.user.is_verified,
      };

      setUser(profile);
      setIsDemoSession(false);
      window.localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials or unverified account.';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginDemoDriver = (driverId?: string) => {
    const demoProfile: UserProfile = {
      ...DEMO_USER_PROFILES.driver,
      username: driverId?.trim() || DEMO_USER_PROFILES.driver.username,
    };
    setUser(demoProfile);
    setIsDemoSession(true);
    setError(null);
    window.localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(demoProfile));
  };

  const logout = async () => {
    try {
      if (!isDemoSession) {
        await api.logout();
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      window.localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      window.localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      window.localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
      setUser(null);
      setIsDemoSession(false);
    }
  };

  const switchDemoRole = (roleKey: 'driver' | 'hospital' | 'police' | 'admin') => {
    const demoProfile = DEMO_USER_PROFILES[roleKey];
    if (demoProfile) {
      setUser(demoProfile);
      window.localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(demoProfile));
    }
  };

  const role: UserRole = user?.role || 'AMBULANCE_DRIVER';
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isDemoSession,
        isLoading,
        error,
        login,
        loginDemoDriver,
        logout,
        switchDemoRole,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
