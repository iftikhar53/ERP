import React, { useState, useEffect, useCallback } from 'react';
import { getRoles, createRole, updateRole, deleteRole } from '../services/roleService';
import { getPermissions } from '../services/permissionService';
import type { Role, Permission } from '../types';
import Notification from '../components/Notification';
import RoleFormModal from '../components/RoleFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import { useAuth } from '../hooks/useAuth';

const RolesPage: React.FC = () => {
    const { hasPermission } = useAuth();
    const [roles, setRoles] = useState<Role[]>([]);
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [rolesData, permissionsData] = await Promise.all([getRoles(), getPermissions()]);
            setRoles(rolesData);
            setPermissions(permissionsData);
        } catch (err) {
            setNotification({ message: 'Failed to fetch roles. You may not have permission.', type: 'error' });
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenFormModal = (role: Role | null = null) => {
        setSelectedRole(role);
        setIsFormModalOpen(true);
    };

    const handleFormSubmit = async (formData: { name: string, description: string, permissionIds: number[] }) => {
        try {
            if (selectedRole) {
                await updateRole({ 
                    role_id_to_update: selectedRole.id, 
                    role_name: formData.name,
                    role_description: formData.description,
                    permission_ids: formData.permissionIds,
                });
                setNotification({ message: 'Role updated successfully!', type: 'success' });
            } else {
                await createRole({
                    role_name: formData.name,
                    role_description: formData.description,
                    permission_ids: formData.permissionIds,
                });
                setNotification({ message: 'Role created successfully!', type: 'success' });
            }
            fetchData();
            return true;
        } catch (error) {
            setNotification({ message: 'Failed to save role.', type: 'error' });
            return false;
        }
    };

    const handleOpenConfirmModal = (role: Role) => {
        setSelectedRole(role);
        setIsConfirmModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!selectedRole) return;
        setIsDeleting(true);
        try {
            await deleteRole(selectedRole.id);
            setNotification({ message: 'Role deleted successfully!', type: 'success' });
            fetchData();
            setIsConfirmModalOpen(false);
            setSelectedRole(null);
        } catch (err) {
            setNotification({ message: 'Failed to delete role.', type: 'error' });
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            <div className="container mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Roles & Permissions</h2>
                    {hasPermission('create_roles') && (
                        <button
                            onClick={() => handleOpenFormModal()}
                            className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        >
                            Add New Role
                        </button>
                    )}
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                    {loading ? (
                         <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading roles...</div>
                    ) : roles.length === 0 ? (
                        <div className="p-6 text-center text-gray-500 dark:text-gray-400">No roles found.</div>
                    ) : (
                        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                            {roles.map(role => (
                                <li key={role.id} className="p-6">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{role.name}</h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{role.description}</p>
                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {role.permissions?.map(p => (
                                                    <span key={p.id} className="px-2 py-1 text-xs font-medium bg-gray-200 text-gray-800 rounded-full dark:bg-gray-600 dark:text-gray-200">
                                                        {p.name}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="flex-shrink-0 flex items-center space-x-3">
                                            {hasPermission('update_roles') && (
                                                <button onClick={() => handleOpenFormModal(role)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                            )}
                                            {hasPermission('delete_roles') && (
                                                <button onClick={() => handleOpenConfirmModal(role)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
                                            )}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
            <RoleFormModal 
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                onSubmit={handleFormSubmit}
                initialData={selectedRole}
                allPermissions={permissions}
            />
            {selectedRole && (
                <ConfirmationModal 
                    isOpen={isConfirmModalOpen}
                    onClose={() => setIsConfirmModalOpen(false)}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Role"
                    message={`Are you sure you want to delete the role "${selectedRole.name}"? This action cannot be undone.`}
                    isLoading={isDeleting}
                />
            )}
        </main>
    );
};

export default RolesPage;