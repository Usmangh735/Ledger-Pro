import { Category, Transaction } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense
  { id: 'cat-1', name: 'Material & Goods', type: 'expense', color: '#EF4444', icon: 'HardHat' },
  { id: 'cat-2', name: 'Daily Wages', type: 'expense', color: '#F59E0B', icon: 'Users' },
  { id: 'cat-3', name: 'Rent & Land', type: 'expense', color: '#8B5CF6', icon: 'Home' },
  { id: 'cat-4', name: 'Utilities', type: 'expense', color: '#10B981', icon: 'Flame' },
  { id: 'cat-5', name: 'Transportation', type: 'expense', color: '#F59E0B', icon: 'Truck' },
  { id: 'cat-6', name: 'Entertainment', type: 'expense', color: '#EC4899', icon: 'Sparkles' },
  { id: 'cat-7', name: 'Healthcare', type: 'expense', color: '#14B8A6', icon: 'HeartPulse' },
  { id: 'cat-udhaar-exp', name: 'Qarz/Udhaar (Hasana)', type: 'expense', color: '#F97316', icon: 'Coins' },
  { id: 'cat-charity-exp', name: 'Allah ki Rah main (Charity)', type: 'expense', color: '#10B981', icon: 'Heart' },
  
  // Income
  { id: 'cat-9', name: 'Cash Deposit', type: 'income', color: '#10B981', icon: 'Briefcase' },
  { id: 'cat-10', name: 'Customer Advances', type: 'income', color: '#8B5CF6', icon: 'Sparkles' },
  { id: 'cat-11', name: 'Material Sales', type: 'income', color: '#3B82F6', icon: 'TrendingUp' },
  { id: 'cat-udhaar-inc', name: 'Qarz Recovery', type: 'income', color: '#F97316', icon: 'Coins' },
  { id: 'cat-12', name: 'Others', type: 'income', color: '#6B7280', icon: 'DollarSign' }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    bookId: 'book-1',
    date: '2024-03-24',
    time: '1:57 pm',
    amount: 20000,
    category: 'Material & Goods',
    type: 'expense',
    notes: 'Raet and Siment Etc',
    currency: '₨',
    paymentMode: 'Cash'
  },
  {
    id: 'tx-2',
    bookId: 'book-1',
    date: '2024-06-29',
    time: '6:45 am',
    amount: 196787,
    category: 'Material Sales',
    type: 'income',
    notes: 'Adv payment for bricks and steel blocks',
    currency: '₨',
    paymentMode: 'Card/Transfer'
  },
  {
    id: 'tx-3',
    bookId: 'book-1',
    date: '2024-06-29',
    time: '12:30 pm',
    amount: 3700000,
    category: 'Customer Advances',
    type: 'income',
    notes: 'Primary bulk advance from Rana Iqbal Malik sb',
    currency: '₨',
    paymentMode: 'Card/Transfer'
  },
  {
    id: 'tx-4',
    bookId: 'book-1',
    date: '2024-06-30',
    time: '9:00 am',
    amount: 3900000,
    category: 'Material & Goods',
    type: 'expense',
    notes: 'Sariah, Bricks and cement mixer loader booking payments',
    currency: '₨',
    paymentMode: 'Card/Transfer'
  }
];
