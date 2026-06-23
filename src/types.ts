export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  icon: string; // lucide-react name string
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  bookId?: string; // Link to specific Cashbook
  date: string; // YYYY-MM-DD
  time?: string; // e.g. 1:57 pm
  amount: number;
  category: string; // Name or ID of category
  type: TransactionType;
  notes?: string;
  currency?: string; // Optional currency symbol e.g. PKR, €, $, etc.
  paymentMode?: string; // Cash, Bank, Online, etc.
}

export interface Cashbook {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  currency?: string;
}

export interface SmartInsight {
  status: 'good' | 'warning' | 'critical';
  title: string;
  message: string;
  tip: string;
}

export interface FinancialSummaryReport {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  incomeByCategory: { name: string; value: number; color: string }[];
  expenseByCategory: { name: string; value: number; color: string }[];
  monthlyTrend: { month: string; income: number; expenses: number }[];
}

export const normalizeCurrency = (c?: string): string => {
  let cur = c || 'Pkr';
  if (cur === '₨' || cur === 'Rs' || cur?.toLowerCase() === 'pkr') cur = 'Pkr';
  if (cur === '€' || cur?.toLowerCase() === 'euro') cur = 'Euro';
  return cur;
};

export const formatMoney = (amount: number, currency?: string, sign?: '+' | '-' | boolean): string => {
  const cur = normalizeCurrency(currency);
  const absAmt = Math.abs(amount || 0);
  const numStr = absAmt.toFixed(2).replace('.', ',');
  
  let prefix = '';
  if (sign === '+') prefix = '+ ';
  else if (sign === '-') prefix = '- ';
  else if (sign === true) prefix = amount >= 0 ? '+ ' : '- ';
  else if (amount < 0) prefix = '- ';

  return `${prefix}${cur} - ${numStr}`;
};

