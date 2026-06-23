import React, { useState } from 'react';
import { Category, Transaction } from '../types';
import CategoryIcon from './CategoryIcon';
import { Plus, Trash2, Edit3, X, Save, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CategoriesManagerProps {
  categories: Category[];
  transactions: Transaction[];
  onAddCategory: (category: Category) => void;
  onUpdateCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
}

const AVAILABLE_ICONS = [
  'Coffee', 'ShoppingBag', 'Home', 'Tv', 'Car', 'Sparkles', 'HeartPulse', 
  'GraduationCap', 'Briefcase', 'TrendingUp', 'Gift', 'Utensils', 
  'Plane', 'Film', 'Dumbbell', 'Gamepad', 'ShieldAlert', 'Heart'
];

const PRESET_COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#14B8A6', '#3B82F6', '#6366F1', 
  '#8B5CF6', '#EC4899', '#6B7280', '#06B6D4', '#F43F5E', '#F97316'
];

export default function CategoriesManager({
  categories,
  transactions = [],
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory
}: CategoriesManagerProps) {
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[4]);
  const [icon, setIcon] = useState(AVAILABLE_ICONS[0]);
  const [error, setError] = useState('');

  const filteredCategories = categories.filter((c) => c.type === activeTab);

  const getCategoryTotal = (categoryName: string, categoryType: 'income' | 'expense') => {
    return transactions
      .filter((t) => t.category.toLowerCase() === categoryName.toLowerCase() && t.type === categoryType)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name cannot be empty');
      return;
    }
    
    // Check duplication
    const duplicate = categories.find(
      (c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.type === activeTab
    );
    if (duplicate) {
      setError('A category with this name already exists');
      return;
    }

    const newCategory: Category = {
      id: 'cat-' + Date.now(),
      name: name.trim(),
      type: activeTab,
      color,
      icon
    };

    onAddCategory(newCategory);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setColor(PRESET_COLORS[0]);
    setIcon(AVAILABLE_ICONS[0]);
    setError('');
    setIsAdding(false);
    setEditingId(null);
  };

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setError('');
  };

  const handleSaveEdit = (cat: Category) => {
    if (!name.trim()) {
      setError('Name cannot be empty');
      return;
    }
    
    const duplicate = categories.find(
      (c) => c.id !== cat.id && c.name.toLowerCase() === name.trim().toLowerCase() && c.type === cat.type
    );
    if (duplicate) {
      setError('Another category with this name already exists');
      return;
    }

    onUpdateCategory({
      ...cat,
      name: name.trim(),
      color,
      icon
    });
    setEditingId(null);
    resetForm();
  };

  return (
    <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 max-w-4xl mx-auto text-slate-850 dark:text-slate-100 transition-all shadow-lg">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white tracking-tight">Manage Categories</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure classes for dynamic automated or manual transaction tagging with real-time totals</p>
        </div>
        
        <button
          onClick={() => {
            setIsAdding(true);
            setEditingId(null);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 dark:bg-slate-100 hover:bg-slate-855 dark:hover:bg-slate-200 text-white dark:text-slate-900 rounded-xl text-xs font-black transition-colors cursor-pointer"
        >
          <Plus size={16} />
          <span>New Category</span>
        </button>
      </div>

      {/* Type Selector Tabs */}
      <div className="flex gap-2 border-b border-slate-100/40 dark:border-slate-800/60 pb-3 mb-6">
        <button
          onClick={() => { setActiveTab('expense'); resetForm(); setEditingId(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'expense'
              ? 'bg-red-50 dark:bg-rose-950/30 text-red-600 dark:text-rose-450 border border-red-100/20 dark:border-red-900/30 font-extrabold'
              : 'text-slate-550 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          Expense Categories
        </button>
        <button
          onClick={() => { setActiveTab('income'); resetForm(); setEditingId(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'income'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100/20 dark:border-emerald-900/30 font-extrabold'
              : 'text-slate-550 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          Income Categories
        </button>
      </div>

      {/* Creation/Edit Drawer */}
      <AnimatePresence>
        {(isAdding || editingId) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border border-slate-100 rounded-xl bg-slate-50/50 p-4 mb-6"
          >
            <form onSubmit={editingId ? (e) => e.preventDefault() : handleCreate} className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-200">
                <span className="text-sm font-medium text-slate-800">
                  {editingId ? 'Edit Category Properties' : `Create Custom ${activeTab === 'expense' ? 'Expense' : 'Income'} Category`}
                </span>
                <button
                  type="button"
                  onClick={resetForm}
                  className="p-1 hover:bg-slate-200 text-slate-500 rounded-full cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-xs font-semibold">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Category Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Subscriptions, Consulting"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-500"
                  />
                </div>

                {/* Color Selection */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Theme Color</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          color === c ? 'scale-125 ring-2 ring-slate-900 ring-offset-1' : 'opacity-85 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Icon selection */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase font-mono">Select Symbol</span>
                  <div className="grid grid-cols-6 gap-2 bg-white px-3 py-2 border border-slate-200 rounded-lg max-h-32 overflow-y-auto">
                    {AVAILABLE_ICONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setIcon(ic)}
                        className={`p-1.5 rounded-lg flex items-center justify-center cursor-pointer transition-all ${
                          icon === ic 
                            ? 'bg-slate-900 text-white' 
                            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                        }`}
                        title={ic}
                      >
                        <CategoryIcon name={ic} size={16} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-dashed border-slate-200">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-white text-slate-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {editingId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const matchedCat = categories.find((c) => c.id === editingId);
                      if (matchedCat) handleSaveEdit(matchedCat);
                    }}
                    className="flex items-center gap-1 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Save size={14} />
                    <span>Save Changes</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="flex items-center gap-1 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Create Category</span>
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCategories.length === 0 ? (
          <div className="col-span-full border border-dashed border-slate-200 dark:border-slate-800/60 py-12 rounded-2xl text-center text-slate-400 dark:text-slate-500">
            <CategoryIcon name="Inbox" className="mx-auto text-slate-300 dark:text-slate-700 mb-2" size={32} />
            <p className="text-xs font-bold font-mono uppercase tracking-wide">No {activeTab} categories set</p>
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const catTotal = getCategoryTotal(cat.name, cat.type);
            return (
              <motion.div
                key={cat.id}
                layout
                className="flex items-center justify-between p-4 border border-slate-100/50 dark:border-slate-800/40 rounded-2xl bg-white/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700/60 hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-center gap-3 truncate">
                  <div
                    style={{ backgroundColor: `${cat.color}15`, color: cat.color }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <CategoryIcon name={cat.icon} size={20} />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-xs tracking-tight leading-tight truncate">{cat.name}</h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase font-bold">{cat.type}</span>
                      <span className="w-1 h-1 bg-slate-200 dark:bg-slate-800 rounded-full" />
                      <span className={`text-[11px] font-mono font-bold ${cat.type === 'income' ? 'text-emerald-600 dark:text-emerald-450' : 'text-slate-900 dark:text-slate-200'}`}>
                        {cat.type === 'income' ? '+' : '-'}{catTotal.toLocaleString()} €
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity shrink-0 ml-2">
                  {deleteConfirmId === cat.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          onDeleteCategory(cat.id);
                          setDeleteConfirmId(null);
                        }}
                        className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-black cursor-pointer transition-colors"
                        title="Confirm deletion"
                      >
                        Sure?
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-350 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          handleStartEdit(cat);
                          setDeleteConfirmId(null);
                        }}
                        className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer transition-colors"
                        title="Edit properties"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(cat.id)}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-955/20 text-slate-400 hover:text-red-500 rounded-lg cursor-pointer transition-colors"
                        title="Remove Category"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
