import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getPermissions,
  createPermission,
  updatePermission,
  deletePermission,
} from '../services/permissionService';
import type { Permission } from '../types';
import PermissionFormModal from '../components/PermissionFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

const PermissionsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');

  const fetchPermissions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getPermissions();
      setPermissions(data);
    } catch (err) {
      setNotification({ message: 'Failed to fetch permissions. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const filteredPermissions = useMemo(() => {
    return permissions.filter(permission => {
        const lowercasedTerm = searchTerm.toLowerCase();
        return (
            permission.name.toLowerCase().includes(lowercasedTerm) ||
            (permission.description && permission.description.toLowerCase().includes(lowercasedTerm))
        );
    });
  }, [permissions, searchTerm]);

  const handleOpenFormModal = (permission: Permission | null = null) => {
    setSelectedPermission(permission);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedPermission(null);
  };

  const handleOpenConfirmModal = (permission: Permission) => {
    setSelectedPermission(permission);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedPermission(null);
  };

  const handleFormSubmit = async (formData: Omit<Permission, 'id'>): Promise<boolean> => {
    try {
      if (selectedPermission) {
        await updatePermission(selectedPermission.id, formData);
        setNotification({ message: 'Permission updated successfully!', type: 'success' });
      } else {
        await createPermission(formData);
        setNotification({ message: 'Permission created successfully!', type: 'success' });
      }
      fetchPermissions();
      return true;
    } catch (err) {
      const error = err as Error;
      const message = error.message.includes('unique constraint') 
        ? 'A permission with this name already exists.'
        : selectedPermission ? 'Failed to update permission.' : 'Failed to create permission.';
      setNotification({ message, type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedPermission) return;
    setIsDeleting(true);
    try {
      await deletePermission(selectedPermission.id);
      setNotification({ message: 'Permission deleted successfully!', type: 'success' });
      fetchPermissions();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete permission. It might be in use by a role.', type: 'error' });
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
      {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Permissions</h2>
            {hasPermission('create_permissions') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New Permission
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
             <input
                type="text"
                placeholder="Search by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full max-w-sm pl-4 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            />
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
                {loading ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading permissions...</div>
                ) : filteredPermissions.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No permissions match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/3">Name</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredPermissions.map((permission) => (
                            <tr key={permission.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{permission.name}</td>
                                <td className="px-6 py-4 whitespace-normal text-sm text-gray-500 dark:text-gray-300">{permission.description || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_permissions') && (
                                        <button onClick={() => handleOpenFormModal(permission)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_permissions') && (
                                        <button onClick={() => handleOpenConfirmModal(permission)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                )}
            </div>
        </div>
      </div>
      <PermissionFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedPermission}
      />
      {selectedPermission && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete Permission"
            message={`Are you sure you want to delete permission '${selectedPermission.name}'? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default PermissionsPage;