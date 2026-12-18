'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return; }
    try {
      const r = await api('/auth/me');
      setUser(r.user);
      setUnread(r.unreadNotifications);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const logout = () => { setToken(null); setUser(null); window.location.href = '/login'; };

  return <AuthCtx.Provider value={{ user, setUser, unread, setUnread, loading, refresh, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

export const ROLE_LABEL = {
  ADMIN: 'Admin', FACULTY: 'Faculty', STUDENT: 'Student', COUNSELLOR: 'Counsellor', SALES: 'Sales',
  MARKETING: 'Marketing', TELECALLER: 'Tele Caller', ACCOUNTS: 'Accounts', EXAM_COORDINATOR: 'Exam Coordinator',
  TPO: 'Placement Officer (TPO)',
};

// Every role the person holds (main role first). Admin can give one person several roles.
export const rolesOf = (user) => (user ? (user.roles?.length ? user.roles : [user.role]) : []);

// hasRole(user, 'COUNSELLOR', 'TELECALLER'): true if the person holds any of them.
export const hasRole = (user, ...roles) => rolesOf(user).some((r) => roles.includes(r));

// Faculty limits (own batches only) apply only when the person has no wider role.
export const facultyOnly = (user) => hasRole(user, 'FACULTY') && !hasRole(user, 'ADMIN', 'COUNSELLOR', 'ACCOUNTS');

export const rolesLabel = (user) => rolesOf(user).map((r) => ROLE_LABEL[r] || r).join(' · ');
