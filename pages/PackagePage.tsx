import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getPackages,
  createPackage,
  updatePackage,
  deletePackage,
} from '../services/packageService';
import type { Package } from '../types';
import PackageFormModal from '../components/PackageFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

type SortableColumn = 'name' | 'quantity_ml' | 'is_active';

const PackagePage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortColumn, setSortColumn] = useState<SortableColumn>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');


  const fetchPackages = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getPackages();
      setPackages(data);
    } catch (err) {
      setNotification({ message: 'Failed to fetch packages. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const sortedAndFilteredPackages = useMemo(() => {
    let filtered = packages.filter(pkg => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm = pkg.name.toLowerCase().includes(lowercasedTerm) || pkg.quantity_ml.toString().includes(lowercasedTerm);

        const matchesStatus = (
            statusFilter === 'all' ||
            (statusFilter === 'active' && pkg.is_active) ||
            (statusFilter === 'inactive' && !pkg.is_active)
        );

        return matchesSearchTerm && matchesStatus;
    });

    filtered.sort((a, b) => {
        const aValue = a[sortColumn];
        const bValue = b[sortColumn];

        let comparison = 0;
        if (typeof aValue === 'string' && typeof bValue === 'string') {
            comparison = aValue.localeCompare(bValue);
        } else if (typeof aValue === 'number' && typeof bValue === 'number') {
            comparison = aValue - bValue;
        } else if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
            comparison = aValue === bValue ? 0 : aValue ? -1 : 1;
        }

        return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;

  }, [packages, searchTerm, statusFilter, sortColumn, sortDirection]);


  const handleOpenFormModal = (pkg: Package | null = null) => {
    setSelectedPackage(pkg);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedPackage(null);
  };

  const handleOpenConfirmModal = (pkg: Package) => {
    setSelectedPackage(pkg);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedPackage(null);
  };

  const handleFormSubmit = async (formData: Omit<Package, 'id' | 'created_at'>): Promise<boolean> => {
    try {
      if (selectedPackage) {
        await updatePackage(selectedPackage.id, formData);
        setNotification({ message: 'Package updated successfully!', type: 'success' });
      } else {
        await createPackage(formData);
        setNotification({ message: 'Package created successfully!', type: 'success' });
      }
      fetchPackages();
      return true;
    } catch (err) {
      setNotification({ message: selectedPackage ? 'Failed to update package.' : 'Failed to create package.', type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedPackage) return;
    setIsDeleting(true);
    try {
      await deletePackage(selectedPackage.id);
      setNotification({ message: 'Package deleted successfully!', type: 'success' });
      fetchPackages();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete package.', type: 'error' });
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSort = (column: SortableColumn) => {
    if (sortColumn === column) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortableHeader = (label: string, columnKey: SortableColumn) => {
    const isSorted = sortColumn === columnKey;
    return (
      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
        <button className="flex items-center space-x-1 group" onClick={() => handleSort(columnKey)}>
          <span className="group-hover:text-gray-800 dark:group-hover:text-gray-100">{label}</span>
          <span className={`transition-opacity duration-200 ${isSorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
            {isSorted && sortDirection === 'asc' ? '▲' : '▼'}
          </span>
        </button>
      </th>
    );
  };

  return (
    <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
      {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Package Setup</h2>
            {hasPermission('create_packages') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New Package
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative flex-1 w-full">
                     <input
                        type="text"
                        placeholder="Search by name or quantity..."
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
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading packages...</div>
                ) : sortedAndFilteredPackages.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No packages match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            {renderSortableHeader('Name', 'name')}
                            {renderSortableHeader('Quantity', 'quantity_ml')}
                            {renderSortableHeader('Status', 'is_active')}
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {sortedAndFilteredPackages.map((pkg) => (
                            <tr key={pkg.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{pkg.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{pkg.quantity_ml}ML</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${pkg.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {pkg.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_packages') && (
                                        <button onClick={() => handleOpenFormModal(pkg)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_packages') && (
                                        <button onClick={() => handleOpenConfirmModal(pkg)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <PackageFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedPackage}
      />
      {selectedPackage && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete Package"
            message={`Are you sure you want to delete ${selectedPackage.name}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default PackagePage;