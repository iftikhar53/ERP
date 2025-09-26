import React, { useState, useEffect, useMemo } from 'react';
import type { SkuRate, SkuWithRelations, AccountCategory } from '../types';

type RateInput = {
    rate: string;
    promo_rate: string;
    discount_amount: string;
}

interface BulkSkuRateFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rates: Omit<SkuRate, 'id' | 'created_at'>[]) => Promise<boolean>;
  allSkus: SkuWithRelations[];
  allAccountCategories: AccountCategory[];
  existingRates: SkuRate[];
}

type SortableColumn = 'skuName' | 'packageName';

const BulkSkuRateFormModal: React.FC<BulkSkuRateFormModalProps> = ({ 
    isOpen, onClose, onSubmit, allSkus, allAccountCategories, existingRates
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [rateInputs, setRateInputs] = useState<Record<number, RateInput>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<SortableColumn>('skuName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    if (isOpen) {
        setSelectedCategoryId('');
        setRateInputs({});
        setSearchTerm('');
        setIsSubmitting(false);
        setSortColumn('skuName');
        setSortDirection('asc');
    }
  }, [isOpen]);
  
  useEffect(() => {
    if (selectedCategoryId) {
        const categoryIdNum = parseInt(selectedCategoryId, 10);
        const initialInputs: Record<number, RateInput> = {};
        allSkus.forEach(sku => {
            const existing = existingRates.find(r => r.sku_id === sku.id && r.account_category_id === categoryIdNum);
            initialInputs[sku.id] = {
                rate: existing?.rate.toString() || '',
                // FIX: Add optional chaining to prevent calling toString on null.
                promo_rate: existing?.promo_rate?.toString() || '',
                discount_amount: existing?.discount_amount.toString() || '0'
            };
        });
        setRateInputs(initialInputs);
    } else {
        setRateInputs({});
    }
  }, [selectedCategoryId, allSkus, existingRates]);

  const sortedAndFilteredSkus = useMemo(() => {
    const filtered = allSkus.filter(sku => 
      sku.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sku.packages?.name && sku.packages.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    
    filtered.sort((a, b) => {
        let aValue: string | undefined | null;
        let bValue: string | undefined | null;
        if (sortColumn === 'skuName') {
            aValue = a.name;
            bValue = b.name;
        } else {
            aValue = a.packages?.name;
            bValue = b.packages?.name;
        }

        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;

        const comparison = aValue.localeCompare(bValue);
        return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [allSkus, searchTerm, sortColumn, sortDirection]);

  if (!isOpen) return null;

  const handleInputChange = (skuId: number, field: keyof RateInput, value: string) => {
    setRateInputs(prev => ({
        ...prev,
        [skuId]: {
            ...prev[skuId],
            [field]: value
        }
    }));
  };
  
  const handleSort = (column: SortableColumn) => {
    if (sortColumn === column) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleSubmit = async () => {
    if (!selectedCategoryId) return;
    setIsSubmitting(true);

    const ratesToUpsert: Omit<SkuRate, 'id' | 'created_at'>[] = Object.entries(rateInputs)
        // FIX: Explicitly type 'inputs' to resolve 'unknown' type error.
        .filter(([, inputs]: [string, RateInput]) => inputs.rate !== '' && !isNaN(parseFloat(inputs.rate))) // Only submit if a valid rate is provided
        // FIX: Explicitly type 'inputs' to resolve 'unknown' type error.
        .map(([skuId, inputs]: [string, RateInput]) => ({
            sku_id: parseInt(skuId, 10),
            account_category_id: parseInt(selectedCategoryId, 10),
            rate: parseFloat(inputs.rate),
            promo_rate: inputs.promo_rate && !isNaN(parseFloat(inputs.promo_rate)) ? parseFloat(inputs.promo_rate) : null,
            discount_amount: inputs.discount_amount && !isNaN(parseFloat(inputs.discount_amount)) ? parseFloat(inputs.discount_amount) : 0,
            is_active: true, // Default to active on bulk update
        }));

    const success = await onSubmit(ratesToUpsert);
    setIsSubmitting(false);
    if(success) {
      onClose();
    }
  };

  const renderSortableHeader = (label: string, column: SortableColumn) => {
    const isSorted = sortColumn === column;
    return (
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            <button className="flex items-center space-x-1 group" onClick={() => handleSort(column)}>
                <span className="group-hover:text-gray-800 dark:group-hover:text-gray-100">{label}</span>
                <span className={`transition-opacity duration-200 ${isSorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                    {isSorted && sortDirection === 'asc' ? '▲' : '▼'}
                </span>
            </button>
        </th>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex justify-center items-center" aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-5xl m-4 max-h-[90vh] flex flex-col">
        <div className="flex-shrink-0 flex justify-between items-center mb-4 border-b border-gray-200 dark:border-gray-700 pb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Bulk Update SKU Rates</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl">&times;</button>
        </div>
        <div className="flex-shrink-0 mb-4">
            <label htmlFor="accountCategoryBulk" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Select Account Category to Update Rates For</label>
            <select
            id="accountCategoryBulk"
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="mt-1 block w-full md:w-1/2 px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
            <option value="" disabled>Select a category...</option>
            {allAccountCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
        </div>

        {selectedCategoryId && (
          <>
            <div className="flex-shrink-0 mb-4">
                <input
                    type="text"
                    placeholder="Search SKUs by name or package..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full md:w-1/2 px-3 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                />
            </div>
            <div className="flex-1 overflow-y-auto pr-2">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                  <tr>
                    {renderSortableHeader('SKU Name', 'skuName')}
                    {renderSortableHeader('Package', 'packageName')}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Promo Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Discount Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {sortedAndFilteredSkus.map(sku => (
                    <tr key={sku.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sku.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {sku.packages ? `${sku.packages.name} (${sku.packages.quantity_ml}ML)` : 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <input type="number" step="0.01" value={rateInputs[sku.id]?.rate || ''} onChange={e => handleInputChange(sku.id, 'rate', e.target.value)} className="w-24 px-2 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md sm:text-sm"/>
                      </td>
                      <td className="px-6 py-4">
                        <input type="number" step="0.01" value={rateInputs[sku.id]?.promo_rate || ''} onChange={e => handleInputChange(sku.id, 'promo_rate', e.target.value)} className="w-24 px-2 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md sm:text-sm"/>
                      </td>
                      <td className="px-6 py-4">
                        <input type="number" step="0.01" min="0" value={rateInputs[sku.id]?.discount_amount || ''} onChange={e => handleInputChange(sku.id, 'discount_amount', e.target.value)} className="w-24 px-2 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md sm:text-sm"/>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        
        <div className="flex-shrink-0 mt-6 flex justify-end space-x-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={isSubmitting || !selectedCategoryId} className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed">
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default BulkSkuRateFormModal;