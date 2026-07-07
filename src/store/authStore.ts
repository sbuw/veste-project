import { create } from 'zustand';

interface User {
  id: string;
  name: string;
  surname: string;
  email: string;
  role: 'ADMIN' | 'MODERATOR' | 'USER';
  groupName?: string;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user, isLoading: false }),
  logout: async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    set({ user: null, isLoading: false });
  },
}));
