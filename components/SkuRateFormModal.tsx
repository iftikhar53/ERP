import React, { useState, useEffect } from 'react';
import type { SkuRate, Sku, AccountCategory } from '../types';

interface SkuRateFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: Omit<SkuRate, 'id' | 'created_at'>) => Promise<boolean>;
  initialData: SkuRate | null;
  allSkus: Sku[];
  allAccountCategories: AccountCategory[];
}

const SkuRateFormModal: React.FC<SkuRateFormModalProps> = ({ isOpen, onClose, onSubmit, initialData, allSkus, allAccountCategories }) => {
  const [skuId, setSkuId] = useState('');
  const [accountCategoryId, setAccountCategoryId] = useState('');
  const [rate, setRate] = useState('');
  const [promoRate, setPromoRate] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ sku?: string; category?: string; rate?: string, promoRate?: string, discount?: string }>();

  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      setSkuId(initialData.sku_id.toString());
      setAccountCategoryId(initialData.account_category_id.toString());
      setRate(initialData.rate.toString());
      setPromoRate(initialData.promo_rate?.toString() || '');
      setDiscountAmount(initialData.discount_amount.toString());
      setIsActive(initialData.is_active);
    } else {
      setSkuId('');
      setAccountCategoryId('');
      setRate('');
      setPromoRate('');
      setDiscountAmount('0');
      setIsActive(true);
    }
    setErrors({});
    setIsSubmitting(false);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { sku?: string; category?: string; rate?: string, promoRate?: string, discount?: string } = {};
    if (!skuId) newErrors.sku = 'SKU is required.';
    if (!accountCategoryId) newErrors.category = 'Account category is required.';
    if (!rate.trim()) {
        newErrors.rate = 'Rate is required.';
    } else if (isNaN(Number(rate))) {
        newErrors.rate = 'Rate must be a number.';
    }

    if (promoRate.trim() && isNaN(Number(promoRate))) newErrors.promoRate = 'Promo rate must be a number.';
    if (discountAmount.trim() && isNaN(Number(discountAmount))) newErrors.discount = 'Discount must be a number.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    const success = await onSubmit({
      sku_id: parseInt(skuId, 10),
      account_category_id: parseInt(accountCategoryId, 10),
      rate: parseFloat(rate),
      promo_rate: promoRate ? parseFloat(promoRate) : null,
      discount_amount: discountAmount ? parseFloat(discountAmount) : 0,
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
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{initialData ? 'Edit SKU Rate' : 'Add New SKU Rate'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto pr-2 space-y-4">
            <div>
              <label htmlFor="sku" className="block text-sm font-medium text-gray-700 dark:text-gray-300">SKU <span className="text-red-500">*</span></label>
              <select
                id="sku"
                value={skuId}
                onChange={(e) => setSkuId(e.target.value)}
                disabled={isEditing}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-200 dark:disabled:bg-gray-700/50"
              >
                <option value="" disabled>Select a SKU</option>
                {allSkus.map(sku => <option key={sku.id} value={sku.id}>{sku.name}</option>)}
              </select>
              {errors?.sku && <p className="text-red-500 text-xs mt-1">{errors.sku}</p>}
            </div>
             <div>
              <label htmlFor="accountCategory" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Category <span className="text-red-500">*</span></label>
              <select
                id="accountCategory"
                value={accountCategoryId}
                onChange={(e) => setAccountCategoryId(e.target.value)}
                disabled={isEditing}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-200 dark:disabled:bg-gray-700/50"
              >
                <option value="" disabled>Select a category</option>
                {allAccountCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
              {errors?.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="rate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Rate <span className="text-red-500">*</span></label>
                    <input type="number" id="rate" value={rate} onChange={e => setRate(e.target.value)} step="0.01" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"/>
                    {errors?.rate && <p className="text-red-500 text-xs mt-1">{errors.rate}</p>}
                </div>
                <div>
                    <label htmlFor="promoRate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Promo Rate</label>
                    <input type="number" id="promoRate" value={promoRate} onChange={e => setPromoRate(e.target.value)} step="0.01" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"/>
                    {errors?.promoRate && <p className="text-red-500 text-xs mt-1">{errors.promoRate}</p>}
                </div>
            </div>

            <div>
              <label htmlFor="discount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Discount Amount</label>
              <input type="number" id="discount" value={discountAmount} onChange={e => setDiscountAmount(e.target.value)} step="0.01" min="0" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"/>
              {errors?.discount && <p className="text-red-500 text-xs mt-1">{errors.discount}</p>}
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

export default SkuRateFormModal;