import React, { createContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { supabase } from '../services/supabaseClient';
import { Session } from '@supabase/supabase-js';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: any) => Promise<void>;
  updateUser: (data: Partial<User & {password?: string}>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        await setUserFromSession(session);
        setLoading(false);
    };
    
    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        await setUserFromSession(session);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);
  
  const setUserFromSession = async (session: Session | null) => {
      if (session) {
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (error) {
              console.error('Error fetching profile:', error);
              setCurrentUser(null);
          } else if (profile) {
              setCurrentUser({
                id: profile.id,
                name: profile.name,
                username: profile.username,
                email: profile.email,
                phone: profile.phone,
                role: profile.role,
                profilePic: profile.profile_pic,
              });
          }
      } else {
          setCurrentUser(null);
      }
  };


  const login = async (username: string, password: string) => {
    // Step 1: Find the user's email from their username in the public profiles table.
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('email')
      .eq('username', username)
      .single();

    if (profileError || !profile) {
      console.error('Login Error: Could not find a profile for that username.', profileError);
      throw new Error('Invalid username or password.');
    }

    // Step 2: Use the retrieved email to sign in with Supabase Auth.
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password,
    });

    if (signInError) {
      // Don't leak whether the username was correct. Use a generic message.
      console.error('Sign In Error:', signInError.message);
      throw new Error('Invalid username or password.');
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setCurrentUser(null);
  };

  const register = async (userData: any) => {
    const { email, password, name, username, phone } = userData;
    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                name,
                username,
                phone,
            }
        }
    });
    if (error) throw error;
  };

  const updateUser = async (data: Partial<User & {password?: string}>) => {
      if (!currentUser) return;
      
      if (data.password) {
          const { error: passError } = await supabase.auth.updateUser({ password: data.password });
          if(passError) throw passError;
      }

      const { profilePic, ...profileData} = data;
      const { data: updatedProfile, error } = await supabase
        .from('profiles')
        .update({ ...profileData, profile_pic: profilePic })
        .eq('id', currentUser.id)
        .select()
        .single();
    
      if (error) throw error;
      
      setCurrentUser({
        id: updatedProfile.id,
        name: updatedProfile.name,
        username: updatedProfile.username,
        email: updatedProfile.email,
        phone: updatedProfile.phone,
        role: updatedProfile.role,
        profilePic: updatedProfile.profile_pic,
      });
  }

  const value = {
    currentUser,
    loading,
    login,
    logout,
    register,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};