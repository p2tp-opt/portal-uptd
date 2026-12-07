import { createContext } from 'react';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'operator' | 'admin';
}

export interface AuthContextType {
  user: AdminUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
