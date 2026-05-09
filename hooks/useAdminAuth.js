// 'use client';
//
// import { create } from 'zustand';
// import { persist } from 'zustand/middleware';
//
// export const useAdminAuth = create(
//     persist(
//         (set, get) => ({
//             token: null,
//             isAuthenticated: false,
//             _hasHydrated: false,
//
//             setHasHydrated: (state) => set({ _hasHydrated: state }),
//
//             login: async (password) => {
//                 const res = await fetch('/api/admin/login', {
//                     method: 'POST',
//                     headers: { 'Content-Type': 'application/json' },
//                     body: JSON.stringify({ password }),
//                 });
//                 const data = await res.json();
//                 if (data.token) {
//                     set({ token: data.token, isAuthenticated: true });
//                     return { success: true };
//                 }
//                 return { success: false, error: data.error };
//             },
//
//             logout: () => set({ token: null, isAuthenticated: false }),
//
//             getAuthHeader: () => {
//                 const { token } = get();
//                 return token ? { Authorization: `Bearer ${token}` } : {};
//             },
//         }),
//         {
//             name: 'fresheats-admin-auth',
//             onRehydrateStorage: () => (state) => {
//                 state?.setHasHydrated(true);
//             },
//         }
//     )
// );

'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAdminAuth = create(
  persist(
    (set, get) => ({
      token: null,
      isAuthenticated: false,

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
    { name: 'fresheats-admin-auth' }
  )
);
