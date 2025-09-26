import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
} from '../services/accountService';
import { getAccountCategories } from '../services/accountCategoryService';
import type { Account, AccountWithRelations, AccountCategory } from '../types';
import AccountFormModal from '../components/AccountFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

const AccountsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [accounts, setAccounts] = useState<AccountWithRelations[]>([]);
  const [accountCategories, setAccountCategories] = useState<AccountCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<AccountWithRelations | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [accountsData, categoriesData] = await Promise.all([
          getAccounts(),
          getAccountCategories()
      ]);
      setAccounts(accountsData);
      setAccountCategories(categoriesData);
    } catch (err) {
      setNotification({ message: 'Failed to fetch accounts. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter(account => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm = 
            account.name.toLowerCase().includes(lowercasedTerm) ||
            (account.address && account.address.toLowerCase().includes(lowercasedTerm)) ||
            (account.contact && account.contact.toLowerCase().includes(lowercasedTerm)) ||
            (account.account_categories?.name.toLowerCase().includes(lowercasedTerm));

        const matchesStatus = (
            statusFilter === 'all' ||
            (statusFilter === 'active' && account.is_active) ||
            (statusFilter === 'inactive' && !account.is_active)
        );

        return matchesSearchTerm && matchesStatus;
    });
  }, [accounts, searchTerm, statusFilter]);

  const handleOpenFormModal = (account: AccountWithRelations | null = null) => {
    setSelectedAccount(account);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedAccount(null);
  };

  const handleOpenConfirmModal = (account: AccountWithRelations) => {
    setSelectedAccount(account);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedAccount(null);
  };

  const handleFormSubmit = async (formData: Omit<Account, 'id' | 'created_at'>): Promise<boolean> => {
    try {
      if (selectedAccount) {
        await updateAccount(selectedAccount.id, formData);
        setNotification({ message: 'Account updated successfully!', type: 'success' });
      } else {
        await createAccount(formData);
        setNotification({ message: 'Account created successfully!', type: 'success' });
      }
      fetchData();
      return true;
    } catch (err) {
       const error = err as Error;
       const message = error.message.includes('unique constraint') 
        ? 'An account with this name already exists.'
        : selectedAccount ? 'Failed to update account.' : 'Failed to create account.';
      setNotification({ message, type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedAccount) return;
    setIsDeleting(true);
    try {
      await deleteAccount(selectedAccount.id);
      setNotification({ message: 'Account deleted successfully!', type: 'success' });
      fetchData();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete account.', type: 'error' });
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
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Accounts</h2>
            {hasPermission('create_accounts') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New Account
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative flex-1 w-full">
                     <input
                        type="text"
                        placeholder="Search by name, address, contact, or category..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                </div>
                <div className="w-full md:w-auto">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                        className="w-full px-4 py-2 text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>
            </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
                {loading ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading accounts...</div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No accounts match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Address</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Contact</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tax (%)</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Extra Discount (PKR)</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredAccounts.map((account) => (
                            <tr key={account.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{account.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{account.account_categories?.name || '-'}</td>
                                <td className="px-6 py-4 whitespace-normal text-sm text-gray-500 dark:text-gray-300">{account.address || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{account.contact || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{account.tax_percentage ?? '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{account.extra_discount_amount ?? '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${account.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {account.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_accounts') && (
                                        <button onClick={() => handleOpenFormModal(account)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_accounts') && (
                                        <button onClick={() => handleOpenConfirmModal(account)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <AccountFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedAccount}
        accountCategories={accountCategories}
      />
      {selectedAccount && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete Account"
            message={`Are you sure you want to delete ${selectedAccount.name}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default AccountsPage;