import { supabase } from './supabase';
import type { Account, AccountWithRelations } from '../types';

type AccountCreate = Omit<Account, 'id' | 'created_at'>;
type AccountUpdate = Partial<AccountCreate>;

export const getAccounts = async (): Promise<AccountWithRelations[]> => {
  const { data, error } = await supabase
    .from('accounts')
    .select('*, account_categories ( name )')
    .order('name', { ascending: true });
    
  if (error) throw error;
  return (data as AccountWithRelations[]) || [];
};

export const createAccount = async (account: AccountCreate): Promise<Account> => {
  const { data, error } = await supabase.from('accounts').insert([account]).select().single();
  if (error) throw error;
  return data;
};

export const updateAccount = async (id: number, account: AccountUpdate): Promise<Account> => {
  const { data, error } = await supabase.from('accounts').update(account).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteAccount = async (id: number): Promise<void> => {
  const { error } = await supabase.from('accounts').delete().eq('id', id);
  if (error) throw error;
};