import { supabase } from './supabase';
import type { Role, Permission } from '../types';

type RoleCreate = {
    role_name: string;
    role_description: string;
    permission_ids: number[];
}

type RoleUpdate = RoleCreate & {
    role_id_to_update: number;
}

export const getRoles = async (): Promise<Role[]> => {
  // Fetch roles and their associated permissions
  const { data, error } = await supabase.from('roles').select(`
    id,
    name,
    description,
    permissions ( id, name, description )
  `).order('name');
  
  if (error) throw error;
  return data || [];
};

export const createRole = async (roleData: RoleCreate): Promise<any> => {
    const { data, error } = await supabase.rpc('create_role_with_permissions', roleData);
    if (error) throw error;
    return data;
}

export const updateRole = async (roleData: RoleUpdate): Promise<void> => {
    const { error } = await supabase.rpc('update_role_with_permissions', roleData);
    if (error) throw error;
}

export const deleteRole = async (id: number): Promise<void> => {
  const { error } = await supabase.from('roles').delete().eq('id', id);
  if (error) throw error;
};