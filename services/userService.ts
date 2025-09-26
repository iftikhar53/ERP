import { supabase } from './supabase';
import type { AppUser, Profile } from '../types';

export const getUsers = async (): Promise<AppUser[]> => {
  const { data, error } = await supabase.rpc('get_all_users');
  if (error) {
    console.error("Error fetching users:", error.message || error);
    throw error;
  }
  return data || [];
};

export const updateUserProfile = async (userId: string, updates: Partial<Profile>): Promise<Profile> => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    console.error("Error updating profile:", error.message || error);
    throw error;
  }
  return data;
};