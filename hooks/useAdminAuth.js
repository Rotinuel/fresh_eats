'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAdminAuth = create(
  persist(
    (set, get) => ({
      token: null,
      isAuthenticated: false,
      // Becomes true once the saved login has been loaded from localStorage.
      // The admin layout waits for this before deciding whether to redirect to /admin/login.
      _hasHydrated: false,

      setHasHydrated: (value) => set({ _hasHydrated: value }),

      login: async (password) => {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = await res.json();
        if (data.token) {
          set({ token: data.token, isAuthenticated: true });
          return { success: true };
        }
        return { success: false, error: data.error };
      },

      logout: () => set({ token: null, isAuthenticated: false }),

      getAuthHeader: () => {
        const { token } = get();
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    }),
    {
      name: 'fresheats-admin-auth',
      // Don't persist the hydration flag itself
      partialize: (state) => ({ token: state.token, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
