import React, { createContext, useState, useEffect, ReactNode } from 'react';
// FIX: Updated Supabase type imports to use '@supabase/supabase-js' for v2 compatibility, resolving AuthError type conflicts.
import type { Session, User, AuthError } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import type { AuthContextType, Profile } from '../types';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [permissions, setPermissions] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const checkUserProfile = async (currentUser: User) => {
    try {
      // 1. Fetch profile to get the role_id.
      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select(`role_id`)
        .eq('user_id', currentUser.id)
        .single();
      
      if (profileError && profileError.code !== 'PGRST116') {
        throw profileError;
      }
      
      if (userProfile && userProfile.role_id) {
        // 2. If a role is assigned, fetch the role details and its permissions.
        const { data: roleData, error: roleError } = await supabase
          .from('roles')
          .select(`name, permissions ( name )`)
          .eq('id', userProfile.role_id)
          .single();
        
        if (roleError) throw roleError;

        setProfile({ user_id: currentUser.id, role_id: userProfile.role_id });
        setIsAdmin(roleData.name === 'Admin');
        
        const userPermissionsArray = (roleData.permissions as unknown as { name: string }[]) || [];
        setPermissions(new Set(userPermissionsArray.map(p => p.name)));

      } else {
        // No profile or role assigned.
        setProfile(null);
        setIsAdmin(false);
        setPermissions(new Set());
      }
    } catch (error) {
      console.error('Error fetching user profile and permissions:', error);
      setProfile(null);
      setIsAdmin(false);
      setPermissions(new Set());
    }
  };

  useEffect(() => {
    // This function handles setting user state based on a session.
    const handleUserSession = async (session: Session | null) => {
        const currentUser = session?.user ?? null;
        setSession(session);
        setUser(currentUser);
        
        if (currentUser) {
            await checkUserProfile(currentUser);
        } else {
            // User is signed out, clear all user-related state.
            setProfile(null);
            setIsAdmin(false);
            setPermissions(new Set());
        }
    };

    // Immediately check for an existing session on mount.
    const checkInitialSession = async () => {
        // Use supabase.auth.getSession() for Supabase JS v2
        const { data: { session } } = await supabase.auth.getSession();
        await handleUserSession(session);
        setLoading(false); // Initial check complete, no longer loading.
    };

    checkInitialSession();

    // Set up a listener for auth state changes (e.g., login, logout).
    // Correct destructuring for onAuthStateChange for Supabase v2.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        handleUserSession(session);
      }
    );

    // Cleanup the listener when the component unmounts.
    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const value: AuthContextType = {
    session,
    user,
    profile,
    loading,
    isAdmin,
    permissions,
    hasPermission: (permission: string) => permissions.has(permission),
    // Use `signInWithPassword` for Supabase v2.
    signInWithPassword: (credentials: {email: string, password: string}): Promise<{ error: AuthError | null }> => 
      supabase.auth.signInWithPassword(credentials).then(({error}) => ({error})),
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};