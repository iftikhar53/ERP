import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getUsers, updateUserProfile } from '../services/userService';
import { getRoles } from '../services/roleService';
import type { AppUser, Role } from '../types';
import Notification from '../components/Notification';
import UserRoleModal from '../components/UserRoleModal';
import { useAuth } from '../hooks/useAuth';

const UsersPage: React.FC = () => {
    const { hasPermission } = useAuth();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [usersData, rolesData] = await Promise.all([getUsers(), getRoles()]);
            setUsers(usersData);
            setRoles(rolesData);
        } catch (err) {
            let errorMessage = 'An unknown error occurred. Please check permissions.';
            if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
                errorMessage = err.message;
            }
            setNotification({ message: `Failed to fetch data: ${errorMessage}`, type: 'error' });
            console.error("Error fetching user data:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredUsers = useMemo(() => {
        return users.filter(user =>
            user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (user.role_name && user.role_name.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [users, searchTerm]);

    const handleEditClick = (user: AppUser) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setSelectedUser(null);
    };

    const handleRoleChange = async (userId: string, roleId: number) => {
        try {
            await updateUserProfile(userId, { role_id: roleId });
            setNotification({ message: 'User role updated successfully!', type: 'success' });
            fetchData(); // Refresh data
            return true;
        } catch (error) {
            setNotification({ message: 'Failed to update user role.', type: 'error' });
            return false;
        }
    };

    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            <div className="container mx-auto">
                <h2 className="text-3xl font-semibold mb-6 text-gray-800 dark:text-gray-200">User Management</h2>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
                     <input
                        type="text"
                        placeholder="Search by email or role..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full max-w-sm pl-4 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading users...</div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="p-6 text-center text-gray-500 dark:text-gray-400">No users found.</div>
                        ) : (
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Email</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Role</th>
                                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{user.email}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{user.role_name || 'Not Assigned'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            {hasPermission('update_user_role') && (
                                                <button onClick={() => handleEditClick(user)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit Role</button>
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
            {selectedUser && (
                <UserRoleModal
                    isOpen={isModalOpen}
                    onClose={handleModalClose}
                    user={selectedUser}
                    roles={roles}
                    onSave={handleRoleChange}
                />
            )}
        </main>
    );
};

export default UsersPage;