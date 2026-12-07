import React, { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { AuthContext, AdminUser } from './auth-context';
import { supabase } from '../services/supabaseClient';

function mapSupabaseUser(sbUser: User | null): AdminUser | null {
  if (!sbUser || !sbUser.email) return null;
  const metaName = typeof sbUser.user_metadata?.name === 'string' ? sbUser.user_metadata.name : '';
  return {
    id: sbUser.id,
    email: sbUser.email,
    name: metaName || 'Operator Teknis P2TP',
    role: 'operator',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(mapSupabaseUser(data.session?.user ?? null));
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(mapSupabaseUser(session?.user ?? null));
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, pass: string) => {
    if (!supabase) {
      return {
        success: false,
        error: 'Layanan autentikasi Supabase belum dikonfigurasi.',
      };
    }

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !pass) {
      return {
        success: false,
        error: 'Email dan kata sandi wajib diisi.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: pass,
    });

    if (error || !data.user) {
      return {
        success: false,
        error: 'Email atau kata sandi operator tidak valid.',
      };
    }

    setUser(mapSupabaseUser(data.user));
    return { success: true };
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
