import { create } from 'zustand';
import { api } from '@/src/api/client';
import type { Capability, LoginInput, Tenant, User } from '@/src/api/types';
import { clearSession, loadSession, saveSession } from './storage';

interface AuthState {
  token: string | null;
  user: User | null;
  tenant: Tenant | null;
  capabilities: Capability[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  tenant: null,
  capabilities: [],
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await loadSession();
      if (raw) {
        const session = JSON.parse(raw) as {
          token: string;
          user: User;
          tenant: Tenant;
          capabilities: Capability[];
        };
        set({
          token: session.token,
          user: session.user,
          tenant: session.tenant,
          capabilities: session.capabilities ?? [],
        });
      }
    } catch {
      // Corrupt session: start clean.
    } finally {
      set({ hydrated: true });
    }
  },

  login: async (input) => {
    const session = await api.login(input);
    await saveSession(JSON.stringify(session));
    set({
      token: session.token,
      user: session.user,
      tenant: session.tenant,
      capabilities: session.capabilities,
      hydrated: true,
    });
  },

  logout: async () => {
    await api.logout();
    await clearSession();
    set({
      token: null,
      user: null,
      tenant: null,
      capabilities: [],
      hydrated: true,
    });
  },
}));

export function useCapability(capability: Capability): boolean {
  return useAuthStore((state) => state.capabilities.includes(capability));
}
