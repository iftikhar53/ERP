import { supabase } from './supabase';
import type { Permission } from '../types';

type PermissionCreate = Omit<Permission, 'id'>;
type PermissionUpdate = Partial<PermissionCreate>;

export const getPermissions = async (): Promise<Permission[]> => {
  const { data, error } = await supabase.from('permissions').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createPermission = async (permission: PermissionCreate): Promise<Permission> => {
  const { data, error } = await supabase.from('permissions').insert([permission]).select().single();
  if (error) throw error;
  return data;
};

export const updatePermission = async (id: number, permission: PermissionUpdate): Promise<Permission> => {
  const { data, error } = await supabase.from('permissions').update(permission).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deletePermission = async (id: number): Promise<void> => {
  const { error } = await supabase.from('permissions').delete().eq('id', id);
  if (error) throw error;
};