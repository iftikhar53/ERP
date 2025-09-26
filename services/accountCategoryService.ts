import { supabase } from './supabase';
import type { AccountCategory } from '../types';

type AccountCategoryCreate = Omit<AccountCategory, 'id' | 'created_at'>;
type AccountCategoryUpdate = Partial<AccountCategoryCreate>;

export const getAccountCategories = async (): Promise<AccountCategory[]> => {
  const { data, error } = await supabase.from('account_categories').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createAccountCategory = async (category: AccountCategoryCreate): Promise<AccountCategory> => {
  const { data, error } = await supabase.from('account_categories').insert([category]).select().single();
  if (error) throw error;
  return data;
};

export const updateAccountCategory = async (id: number, category: AccountCategoryUpdate): Promise<AccountCategory> => {
  const { data, error } = await supabase.from('account_categories').update(category).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteAccountCategory = async (id: number): Promise<void> => {
  const { error } = await supabase.from('account_categories').delete().eq('id', id);
  if (error) throw error;
};
