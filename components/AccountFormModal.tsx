import React, { useState, useEffect } from 'react';
import type { Account, AccountCategory } from '../types';

interface AccountFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: Omit<Account, 'id' | 'created_at'>) => Promise<boolean>;
  initialData: Account | null;
  accountCategories: AccountCategory[];
}

const AccountFormModal: React.FC<AccountFormModalProps> = ({ isOpen, onClose, onSubmit, initialData, accountCategories }) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [taxPercentage, setTaxPercentage] = useState('');
  const [extraDiscountAmount, setExtraDiscountAmount] = useState('');
  const [accountCategoryId, setAccountCategoryId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string, category?: string, tax?: string, extraDiscount?: string }>({});

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setAddress(initialData.address || '');
      setContact(initialData.contact || '');
      setTaxPercentage(initialData.tax_percentage?.toString() || '');
      setExtraDiscountAmount(initialData.extra_discount_amount?.toString() || '');
      setAccountCategoryId(initialData.account_category_id.toString());
      setIsActive(initialData.is_active);
    } else {
      setName('');
      setAddress('');
      setContact('');
      setTaxPercentage('');
      setExtraDiscountAmount('');
      setAccountCategoryId('');
      setIsActive(true);
    }
    setErrors({});
    setIsSubmitting(false);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { name?: string, category?: string, tax?: string, extraDiscount?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Name is required.';
    }
    if (!accountCategoryId) {
      newErrors.category = 'Account category is required.';
    }
    if (taxPercentage && (isNaN(Number(taxPercentage)) || Number(taxPercentage) < 0 || Number(taxPercentage) > 100)) {
        newErrors.tax = 'Tax must be a number between 0 and 100.';
    }
    if (extraDiscountAmount && isNaN(Number(extraDiscountAmount))) {
        newErrors.extraDiscount = 'Discount must be a valid number.';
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
        address,
        contact,
        tax_percentage: taxPercentage ? parseFloat(taxPercentage) : null,
        extra_discount_amount: extraDiscountAmount ? parseFloat(extraDiscountAmount) : null,
        account_category_id: parseInt(accountCategoryId, 10),
        is_active: isActive 
    });
    setIsSubmitting(false);
    if(success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex justify-center items-center" aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg m-4 max-h-[90vh] flex flex-col">
        <div className="flex-shrink-0 flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{initialData ? 'Edit Account' : 'Add New Account'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto pr-2 space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name <span className="text-red-500">*</span></label>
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
              <label htmlFor="accountCategory" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Category <span className="text-red-500">*</span></label>
              <select
                id="accountCategory"
                value={accountCategoryId}
                onChange={(e) => setAccountCategoryId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              >
                <option value="" disabled>Select a category</option>
                {accountCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
              {errors?.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
          </div>
          <div>
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
            <textarea
              id="address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contact</label>
                <input
                    type="text"
                    id="contact"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="tax" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tax (%)</label>
                <input
                    type="number"
                    id="tax"
                    value={taxPercentage}
                    onChange={(e) => setTaxPercentage(e.target.value)}
                    step="0.01"
                    min="0"
                    max="100"
                    className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.tax && <p className="text-red-500 text-xs mt-1">{errors.tax}</p>}
              </div>
          </div>
          <div>
            <label htmlFor="extra_discount_amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Extra Discount (PKR)</label>
            <input
                type="number"
                id="extra_discount_amount"
                value={extraDiscountAmount}
                onChange={(e) => setExtraDiscountAmount(e.target.value)}
                step="0.01"
                min="0"
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
            {errors.extraDiscount && <p className="text-red-500 text-xs mt-1">{errors.extraDiscount}</p>}
          </div>
          <div className="flex items-center">
            <input
              id="is_active"
              name="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
              Active
            </label>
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

export default AccountFormModal;