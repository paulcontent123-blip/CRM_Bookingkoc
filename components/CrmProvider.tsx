'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, errorText, send } from '@/lib/api-client';
import type { Campaign, KocFilters } from '@/lib/types';
import type { SessionUser } from '@/types/auth';

type ToastType = 'green' | 'red' | undefined;
interface Toast { id: number; msg: string; type: ToastType }

const DEFAULT_FILTERS: KocFilters = { search: '', platform: '', status: '', type: '', category: '', fee: '', kind: '', worked: '', missing: '', page: 1, view: 'table' };

interface CrmContextValue {
  ready: boolean;
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  campaigns: Campaign[];
  reloadCampaigns: () => Promise<void>;
  /** Tăng sau mỗi lần sửa KOC để danh sách và thống kê tải lại. */
  kocVersion: number;
  kocChanged: () => void;
  filters: KocFilters;
  setFilters: (patch: Partial<KocFilters>) => void;
  modal: ReactNode;
  openModal: (node: ReactNode) => void;
  closeModal: () => void;
  toast: (msg: string, type?: ToastType) => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm phải nằm trong CrmProvider');
  return ctx;
}

export default function CrmProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [kocVersion, setKocVersion] = useState(0);
  const [filters, setFiltersState] = useState(DEFAULT_FILTERS);
  const [modal, setModal] = useState<ReactNode>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((msg: string, type?: ToastType) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  useEffect(() => {
    api<SessionUser>('/auth/me').then(setUser).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);

  const reloadCampaigns = useCallback(async () => {
    try {
      setCampaigns(await api<Campaign[]>('/campaigns'));
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    if (user) reloadCampaigns();
  }, [user, reloadCampaigns]);

  const login = useCallback(async (email: string, password: string) => {
    setUser(await send<SessionUser>('POST', '/auth/login', { email, password }));
  }, []);

  const logout = useCallback(async () => {
    await send('POST', '/auth/logout');
    // Tải lại toàn trang để không còn dữ liệu trong bộ nhớ.
    window.location.assign('/login');
  }, []);

  const kocChanged = useCallback(() => setKocVersion((v) => v + 1), []);
  const setFilters = useCallback((patch: Partial<KocFilters>) => setFiltersState((f) => ({ ...f, ...patch })), []);
  const openModal = useCallback((node: ReactNode) => setModal(node), []);
  const closeModal = useCallback(() => setModal(null), []);

  return (
    <CrmContext.Provider value={{ ready, user, login, logout, campaigns, reloadCampaigns, kocVersion, kocChanged, filters, setFilters, modal, openModal, closeModal, toast }}>
      {children}
      {modal}
      <div id="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className="toast" style={{ borderLeft: `3px solid var(${t.type === 'green' ? '--green' : t.type === 'red' ? '--red' : '--org'})` }}>
            {t.msg}
          </div>
        ))}
      </div>
    </CrmContext.Provider>
  );
}
