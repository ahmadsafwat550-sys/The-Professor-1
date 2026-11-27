import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dataService } from '../services/dataService';
import { GradeLevel, PublicUser } from '../types';

interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  signup: (payload: {
    fullName: string;
    email: string;
    phone: string;
    grade: GradeLevel;
    password: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  updateProfile: (updates: { fullName: string; email: string; phone: string; grade: GradeLevel }) => Promise<PublicUser>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dataService
      .getCurrentSessionUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await dataService.login(email, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const signup = useCallback(
    async (payload: { fullName: string; email: string; phone: string; grade: GradeLevel; password: string }) => {
      const created = await dataService.signup(payload);
      setUser(created);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    await dataService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (updates: { fullName: string; email: string; phone: string; grade: GradeLevel }) => {
      if (!user) throw new Error('Not authenticated.');
      const updated = await dataService.updateProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.changePassword(user.id, currentPassword, newPassword);
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
