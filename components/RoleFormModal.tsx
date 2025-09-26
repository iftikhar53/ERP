import React, { useState, useEffect } from 'react';
import type { Role, Permission } from '../types';

interface RoleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: { name: string; description: string, permissionIds: number[] }) => Promise<boolean>;
  initialData: Role | null;
  allPermissions: Permission[];
}

const RoleFormModal: React.FC<RoleFormModalProps> = ({ isOpen, onClose, onSubmit, initialData, allPermissions }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string }>({});

  useEffect(() => {
    if (isOpen) {
        if (initialData) {
            setName(initialData.name);
            setDescription(initialData.description || '');
            setSelectedPermissions(new Set(initialData.permissions.map(p => p.id)));
        } else {
            setName('');
            setDescription('');
            setSelectedPermissions(new Set());
        }
        setErrors({});
        setIsSubmitting(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handlePermissionToggle = (permissionId: number) => {
    const newSelection = new Set(selectedPermissions);
    if (newSelection.has(permissionId)) {
      newSelection.delete(permissionId);
    } else {
      newSelection.add(permissionId);
    }
    setSelectedPermissions(newSelection);
  };

  const validate = () => {
    const newErrors: { name?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Role name is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    const success = await onSubmit({
      name,
      description,
      permissionIds: Array.from(selectedPermissions),
    });
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex justify-center items-center" aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg m-4 max-h-[90vh] flex flex-col">
        <div className="flex-shrink-0 flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{initialData ? 'Edit Role' : 'Add New Role'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
              <textarea
                id="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Permissions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-gray-200 dark:border-gray-700 rounded-md p-4 max-h-60 overflow-y-auto">
                {allPermissions.map(permission => (
                  <div key={permission.id} className="flex items-center">
                    <input
                      id={`permission-${permission.id}`}
                      type="checkbox"
                      checked={selectedPermissions.has(permission.id)}
                      onChange={() => handlePermissionToggle(permission.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`permission-${permission.id}`} className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                      {permission.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>
         <div className="flex-shrink-0 mt-6 flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400">
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
      </div>
    </div>
  );
};

export default RoleFormModal;
