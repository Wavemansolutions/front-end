'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export interface User {
  id: string;
  name: string;
  email: string;
  companyName: string;
  phone: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: Partial<User> & { password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Check if user is already logged in
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          // Fetch user profile from database
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile) {
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              name: profile.full_name || '',
              companyName: profile.company_name || '',
              phone: profile.phone || '',
            });
            // Store token in localStorage for API calls
            localStorage.setItem('telecom_token', session.access_token);
            setIsAuthenticated(true);
          }
        }
      } catch (error) {
        console.log('[v0] Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        // Fetch user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: profile.full_name || '',
            companyName: profile.company_name || '',
            phone: profile.phone || '',
          });
          localStorage.setItem('telecom_token', session.access_token);
          setIsAuthenticated(true);
        }
      } else {
        setUser(null);
        localStorage.removeItem('telecom_token');
        setIsAuthenticated(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [supabase]);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.session?.user) {
        // Fetch user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single();

        if (profile) {
          setUser({
            id: data.session.user.id,
            email: data.session.user.email || '',
            name: profile.full_name || '',
            companyName: profile.company_name || '',
            phone: profile.phone || '',
          });
        }
        localStorage.setItem('telecom_token', data.session.access_token);
        setIsAuthenticated(true);
        router.push('/dashboard');
      }
    } catch (error) {
      console.log('[v0] Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: Partial<User> & { password: string }) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email: userData.email!,
        password: userData.password,
      });

      if (error) throw error;

      if (data.user) {
        // Create profile
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: data.user.id,
            email: data.user.email,
            full_name: userData.name,
            company_name: userData.companyName || '',
            phone: userData.phone || '',
          },
        ]);

        if (profileError) throw profileError;

        setUser({
          id: data.user.id,
          email: data.user.email || '',
          name: userData.name || '',
          companyName: userData.companyName || '',
          phone: userData.phone || '',
        });

        router.push('/auth/sign-up-success');
      }
    } catch (error) {
      console.log('[v0] Register error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      localStorage.removeItem('telecom_token');
      setIsAuthenticated(false);
      router.push('/');
    } catch (error) {
      console.log('[v0] Logout error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
