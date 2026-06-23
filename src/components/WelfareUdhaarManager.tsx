import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, Category } from '../types';
import CategoryIcon from './CategoryIcon';
import { 
  Heart, 
  Coins, 
  UserMinus, 
  UserPlus, 
  Plus, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  ArrowLeftRight, 
  Sparkles, 
  Gift, 
  Trash2,
  Calendar,
  DollarSign,
  Edit3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WelfareUdhaarManagerProps {
  transactions: Transaction[];
  categories: Category[];
  onAddTransaction: (entry: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

// Custom interface for active detailed loans registered in our book
interface SmartLoan {
  id: string;
  personName: string;
  amount: number;
  type: 'lent' | 'borrowed'; // lent = we gave to them; borrowed = we took from them
  date: string;
  notes?: string;
  currency: string;
  isSettled: boolean;
  settledDate?: string;
}

const ISLAMIC_CHARITY_QUOTES = [
  {
    text: "Aur Allah ki rah main kharch karo aur apne hatho ko halakat main na dalo, aur ihsan karo. Beshak Allah ihsan karne walo ko dost rakhta hai.",
    source: "Surah Al-Baqarah (195)"
  },
  {
    text: "Tum hargiz bhalai ko nahi pahunch sakoge jab tak tum un cheezon main se kharch na karo jo tumhe mehboob hain.",
    source: "Surah Al-Imran (92)"
  },
  {
    text: "Sadqah dene se maal kam nahi hota, aur jo maaf karta hai Allah us ki izzat barha deta hai.",
    source: "Sahih Muslim"
  },
  {
    text: "Sab se behtareen sadqah wo hai jo apne kisi qareebi rishtadar (family) par kiya jaye jo dushman rakhta ho.",
    source: "Al-Tirmidhi"
  },
  {
    text: "Rishtadaron ko unka haq do, aur miskeenon aur musafiron ko bhi. Beshak silaa-rahmi rizq main barkat ka baas banti hai.",
    source: "Hadith"
  }
];

export default function WelfareUdhaarManager({
  transactions,
  categories,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction
}: WelfareUdhaarManagerProps) {
  // We keep a separate, highly visual loan book in localStorage for tracking active pending debts.
  const [loans, setLoans] = useState<SmartLoan[]>([]);

  // Editing state variables
  const [editingLoanId, setEditingLoanId] = useState<string | null>(null);
  const [editingCharityId, setEditingCharityId] = useState<string | null>(null);
  const [deleteConfirmLoanId, setDeleteConfirmLoanId] = useState<string | null>(null);
  const [deleteConfirmCharityId, setDeleteConfirmCharityId] = useState<string | null>(null);
  
  // Custom loan creation state
  const [personName, setPersonName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanType, setLoanType] = useState<'lent' | 'borrowed'>('lent');
  const [loanCurrency, setLoanCurrency] = useState('€');
  const [loanNotes, setLoanNotes] = useState('');
  const [loanDate, setLoanDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Quick charity logging state
  const [charityAmt, setCharityAmt] = useState('');
  const [charityCurrency, setCharityCurrency] = useState('€');
  const [charityNote, setCharityNote] = useState('');
  const [charityDate, setCharityDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Settings for custom monthly charity target
  const [monthlyCharityGoal, setMonthlyCharityGoal] = useState(() => {
    return Number(localStorage.getItem('smart_charity_goal')) || 150;
  });

  // Motivational quote state
  const [qIndex, setQIndex] = useState(0);

  // Load Loans from LS
  useEffect(() => {
    const stored = localStorage.getItem('smart_loans_book');
    if (stored) {
      setLoans(JSON.parse(stored));
    } else {
      // Mock initial active Qarz so they understand instantly
      const initial: SmartLoan[] = [
        {
          id: 'loan-1',
          personName: 'Ahmed Malik',
          amount: 250,
          type: 'lent',
          date: '2026-05-25',
          notes: 'Ahmed ko Qarz-e-Hasana diya (Lent to Ahmed)',
          currency: '€',
          isSettled: false
        },
        {
          id: 'loan-2',
          personName: 'Ali Raza Bhai',
          amount: 500,
          type: 'borrowed',
          date: '2026-05-26',
          notes: 'Bhai se Udhaar liya helper loan',
          currency: '€',
          isSettled: false
        }
      ];
      setLoans(initial);
      localStorage.setItem('smart_loans_book', JSON.stringify(initial));
    }
    
    // Cycle quotes casually
    setQIndex(Math.floor(Math.random() * ISLAMIC_CHARITY_QUOTES.length));
  }, []);

  // Update dynamic LS for loans
  const syncLoans = (updated: SmartLoan[]) => {
    setLoans(updated);
    localStorage.setItem('smart_loans_book', JSON.stringify(updated));
  };

  // Add/Edit Loan handler
  const handleCreateLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName || !loanAmount) return;

    const parsed = parseFloat(loanAmount);
    if (isNaN(parsed) || parsed <= 0) return;

    if (editingLoanId) {
      const updatedLoans = loans.map((l) => {
        if (l.id === editingLoanId) {
          return {
            ...l,
            personName: personName.trim(),
            amount: parsed,
            type: loanType,
            date: loanDate,
            currency: loanCurrency,
            notes: loanNotes.trim() || undefined
          };
        }
        return l;
      });
      syncLoans(updatedLoans);
      setEditingLoanId(null);
      alert("Loan record updated successfully!");
    } else {
      const newLoan: SmartLoan = {
        id: 'loan-' + Date.now(),
        personName: personName.trim(),
        amount: parsed,
        type: loanType,
        date: loanDate,
        notes: loanNotes.trim() || undefined,
        currency: loanCurrency,
        isSettled: false
      };

      const nextLoans = [newLoan, ...loans];
      syncLoans(nextLoans);

      // Smart Integration: Automatically post a transaction to the standard ledger block too!
      onAddTransaction({
        amount: parsed,
        category: 'Qarz/Udhaar (Hasana)',
        type: loanType === 'lent' ? 'expense' : 'income', // Lending is outflow, Borrowing is inflow
        notes: `${loanType === 'lent' ? 'Qarz Diya' : 'Qarz Liya'} to/from: ${personName.trim()} ${loanNotes ? `(${loanNotes.trim()})` : ''}`,
        date: loanDate,
        currency: loanCurrency
      });
    }

    // Reset Form
    setPersonName('');
    setLoanAmount('');
    setLoanNotes('');
    setLoanDate(new Date().toISOString().split('T')[0]);
    setLoanCurrency('€');
    setLoanType('lent');
  };

  const handleStartEditLoan = (loan: SmartLoan) => {
    setEditingLoanId(loan.id);
    setPersonName(loan.personName);
    setLoanAmount(String(loan.amount));
    setLoanType(loan.type);
    setLoanCurrency(loan.currency);
    setLoanNotes(loan.notes || '');
    setLoanDate(loan.date);
  };

  const handleCancelEditLoan = () => {
    setEditingLoanId(null);
    setPersonName('');
    setLoanAmount('');
    setLoanNotes('');
    setLoanDate(new Date().toISOString().split('T')[0]);
    setLoanCurrency('€');
    setLoanType('lent');
  };

  // Settle Loan handler
  const handleSettleLoan = (id: string) => {
    const matched = loans.find(l => l.id === id);
    if (!matched) return;

    const updated = loans.map(l => {
      if (l.id === id) {
        return {
          ...l,
          isSettled: true,
          settledDate: new Date().toISOString().split('T')[0]
        };
      }
      return l;
    });
    syncLoans(updated);

    // Smart Integration: Automatically register the settlement in standard cash transaction history too!
    onAddTransaction({
      amount: matched.amount,
      category: 'Qarz/Udhaar (Hasana)',
      type: matched.type === 'lent' ? 'income' : 'expense', // Settle Lent = Inflow cash comes back, Settle Borrowed = Outflow cash leaves
      notes: `Settle: ${matched.type === 'lent' ? 'Udhaar Wapas Mila' : 'Udhaar Wapas Ada Kiya'} from/to ${matched.personName}`,
      date: new Date().toISOString().split('T')[0],
      currency: matched.currency
    });
  };

  // Delete Loan row helper
  const handleDeleteLoan = (id: string) => {
    const remaining = loans.filter(l => l.id !== id);
    syncLoans(remaining);
  };

  // Quick log/Edit charity wrapper
  const handleLogCharity = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(charityAmt);
    if (isNaN(parsed) || parsed <= 0) return;

    if (editingCharityId) {
      const matchedTx = transactions.find(t => t.id === editingCharityId);
      if (matchedTx) {
        onUpdateTransaction({
          ...matchedTx,
          amount: parsed,
          currency: charityCurrency,
          notes: charityNote.trim() ? `Allah ki Rah main: ${charityNote.trim()}` : 'Allah ki raza aur rishtadar madad',
          date: charityDate
        });
        alert("Charity record updated successfully!");
      }
      setEditingCharityId(null);
    } else {
      // Direct entry to standard transaction ledger in Charity Category
      onAddTransaction({
        amount: parsed,
        category: 'Allah ki Rah main (Charity & Relatives)',
        type: 'expense',
        notes: charityNote.trim() ? `Allah ki Rah main: ${charityNote.trim()}` : 'Allah ki raza aur rishtadar madad',
        date: charityDate,
        currency: charityCurrency
      });
      // Alert or positive confirmation
      alert("Ma Sha Allah! Your charity spending has been successfully added to your ledger.");
    }

    // Reset State
    setCharityAmt('');
    setCharityNote('');
    setCharityDate(new Date().toISOString().split('T')[0]);
    setCharityCurrency('€');
  };

  const handleStartEditCharity = (tx: Transaction) => {
    setEditingCharityId(tx.id);
    setCharityAmt(String(tx.amount));
    setCharityCurrency(tx.currency || '€');
    const cleanNote = tx.notes ? tx.notes.replace(/^Allah ki Rah main:\s*/, '') : '';
    setCharityNote(cleanNote);
    setCharityDate(tx.date);
  };

  const handleCancelEditCharity = () => {
    setEditingCharityId(null);
    setCharityAmt('');
    setCharityNote('');
    setCharityDate(new Date().toISOString().split('T')[0]);
    setCharityCurrency('€');
  };

  // Save Goal to LS
  const handleSaveGoal = (goalVal: number) => {
    setMonthlyCharityGoal(goalVal);
    localStorage.setItem('smart_charity_goal', String(goalVal));
  };

  // Group stats calculations
  const statsSummary = useMemo(() => {
    let totalLentPending = 0;       // Receivables - money we are owed
    let totalBorrowedPending = 0;   // Payables - money we owe

    loans.forEach(loan => {
      if (!loan.isSettled) {
        if (loan.type === 'lent') {
          totalLentPending += loan.amount;
        } else {
          totalBorrowedPending += loan.amount;
        }
      }
    });

    // Monthly total expenditure on charity ("Allah ki Rah main")
    // Let's filter transaction dates matching current month
    const curMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
    let currentMonthCharityTotal = 0;
    let allTimeCharityTotal = 0;

    transactions.forEach(tx => {
      if (tx.category === 'Allah ki Rah main (Charity & Relatives)' || tx.category.includes('Rah main')) {
        allTimeCharityTotal += tx.amount;
        if (tx.date.startsWith(curMonthStr)) {
          currentMonthCharityTotal += tx.amount;
        }
      }
    });

    return {
      lentPending: totalLentPending,
      borrowedPending: totalBorrowedPending,
      curMonthCharity: currentMonthCharityTotal,
      allTimeCharity: allTimeCharityTotal,
      charityPct: monthlyCharityGoal > 0 ? (currentMonthCharityTotal / monthlyCharityGoal) * 100 : 0
    };
  }, [loans, transactions, monthlyCharityGoal]);

  // Filter transactions specific to Charity
  const charityTransactions = useMemo(() => {
    return transactions.filter(tx => 
      tx.category === 'Allah ki Rah main (Charity & Relatives)' || tx.category.includes('Rah main')
    );
  }, [transactions]);

  return (
    <div className="space-y-8 pb-12">
      {/* Intro Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-indigo-950 to-slate-950 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 opacity-15 pointer-events-none">
          <Heart size={200} className="text-emerald-300" />
        </div>
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold tracking-wider uppercase rounded-md border border-emerald-500/30">
              Barakah & Trust
            </span>
            <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold tracking-wider uppercase rounded-md border border-indigo-500/30">
              Smart Ledger
            </span>
          </div>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Manage friendly borrowing/lending (Udhaar) meticulously to protect trust, and monitor your family support & charity spent solely to seek Allah's pleasure ("الله کی پسندیدگی").
          </p>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* COL 1: SMART UDHAAR / QARZ-E-HASANA SECTION (8-cols wide) */}
        <div className="lg:col-span-8 flex flex-col gap-6">

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Receivable Stat Card (Money Lent to Others) */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-5 shadow-lg shadow-slate-100/10 dark:shadow-black/20 flex items-center justify-between transition-all">
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></span>
                  Udhaar Dena (Receivables)
                </span>
                <p className="text-2xl font-black text-slate-950 dark:text-white">
                  {statsSummary.lentPending.toLocaleString()} €
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-450 font-semibold">Hum ne logon se lena hai</p>
              </div>
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/30 rounded-2xl text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
                <UserMinus size={22} />
              </div>
            </div>

            {/* Payable Stat Card (Money Borrowed from Others) */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-5 shadow-lg shadow-slate-100/10 dark:shadow-black/20 flex items-center justify-between border-l-4 border-l-indigo-500 transition-all">
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></span>
                  Udhaar Lena (Payables)
                </span>
                <p className="text-2xl font-black text-slate-950 dark:text-white">
                  {statsSummary.borrowedPending.toLocaleString()} €
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-450 font-semibold">Hum ne wapas ada karna hai</p>
              </div>
              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
                <UserPlus size={22} />
              </div>
            </div>
          </div>

          {/* Active Qarz Register Ledger list */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl shadow-lg p-6 space-y-6 transition-all text-slate-800 dark:text-slate-100">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-extrabold text-slate-950 dark:text-white tracking-tight text-base flex items-center gap-2">
                  <ArrowLeftRight size={18} className="text-slate-500 dark:text-slate-400" />
                  <span>Interactive Qarz Settlement Register</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Smart loan registry to tracking lending limits and pending settlements</p>
              </div>
            </div>

            {/* Active Outstanding Loans Table */}
            {loans.length === 0 ? (
              <div className="border border-dashed border-slate-200 py-16 rounded-xl text-center text-slate-400">
                <Coins className="mx-auto text-slate-300 mb-2" size={36} />
                <h4 className="font-bold text-slate-700 text-sm">No Active Friendly Loans</h4>
                <p className="text-xs mt-1">Add friendly lending or borrowing items below to orchestrate.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {loans.map((loan) => (
                  <div
                    key={loan.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-2xl transition-all ${
                      loan.isSettled 
                        ? 'bg-slate-50/40 dark:bg-slate-950/20 border-slate-100 dark:border-slate-800/40 opacity-60 text-slate-400' 
                        : loan.type === 'lent'
                          ? 'bg-amber-50/20 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30 hover:border-amber-300 dark:hover:border-amber-800'
                          : 'bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/30 hover:border-indigo-300 dark:hover:border-indigo-800'
                    }`}
                  >
                    {/* Left: Metadata */}
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        loan.isSettled 
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400' 
                          : loan.type === 'lent'
                            ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                            : 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400'
                      }`}>
                        {loan.isSettled ? (
                          <CheckCircle size={16} />
                        ) : loan.type === 'lent' ? (
                          <UserMinus size={16} />
                        ) : (
                          <UserPlus size={16} />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm">{loan.personName}</span>
                          <span className={`text-[10px] px-2 py-0.5 font-mono font-bold rounded-md ${
                            loan.isSettled
                              ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              : loan.type === 'lent'
                                ? 'bg-amber-100/60 dark:bg-amber-950/40 text-amber-805 dark:text-amber-400'
                                : 'bg-indigo-100/60 dark:bg-indigo-950/40 text-indigo-805 dark:text-indigo-400'
                          }`}>
                            {loan.isSettled 
                              ? 'Settled (Ada Shuda)' 
                              : loan.type === 'lent'
                                ? 'Udhaar Diya (Receivable)' 
                                : 'Udhaar Liya (Payable)'}
                          </span>
                        </div>
                        {loan.notes && (
                          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 italic">"{loan.notes}"</p>
                        )}
                        <div className="flex items-center gap-3 text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-1 font-bold">
                          <span className="flex items-center gap-0.5">
                            <Calendar size={10} />
                            {loan.date}
                          </span>
                          {loan.isSettled && loan.settledDate && (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                              ✓ Closed on {loan.settledDate}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Currency with action settlement buttons */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 mt-3 sm:mt-0 border-t sm:border-t-0 border-slate-100 pt-2 sm:pt-0">
                      <span className={`text-sm font-black font-mono ${
                        loan.isSettled 
                          ? 'text-slate-400 line-through' 
                          : loan.type === 'lent' 
                            ? 'text-amber-600' 
                            : 'text-indigo-600'
                      }`}>
                        {loan.amount.toFixed(2)} {loan.currency}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {!loan.isSettled && (
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleSettleLoan(loan.id)}
                            className={`px-3 py-1 text-[11px] font-bold rounded-lg cursor-pointer flex items-center gap-1 ${
                              loan.type === 'lent'
                                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                            }`}
                            title="Mark as Settled / Cleared"
                          >
                            <CheckCircle size={12} />
                            <span>Wapas Mila/Ada Kiya</span>
                          </motion.button>
                        )}
                        {deleteConfirmLoanId === loan.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                handleDeleteLoan(loan.id);
                                setDeleteConfirmLoanId(null);
                              }}
                              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-black cursor-pointer transition-colors"
                              title="Confirm registration deletion"
                            >
                              Sure?
                            </button>
                            <button
                              onClick={() => setDeleteConfirmLoanId(null)}
                              className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                handleStartEditLoan(loan);
                                setDeleteConfirmLoanId(null);
                              }}
                              className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 text-slate-400 dark:text-slate-350 rounded-lg cursor-pointer transition-colors"
                              title="Edit Qarz Details"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmLoanId(loan.id)}
                              className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 hover:text-red-600 text-slate-400 dark:text-slate-350 rounded-lg cursor-pointer transition-colors"
                              title="Remove from Qarz Sheet"
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Register New Friendly Qarz (Udhaar Form) */}
            <form onSubmit={handleCreateLoan} className="bg-slate-50/50 dark:bg-slate-950/45 border border-slate-150/40 dark:border-slate-800/60 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase">
                  {editingLoanId ? '📝 Edit Friendly Qarz Profile' : 'Quick Add Friendly Qarz (Udhaar Entry)'}
                </span>
                {editingLoanId && (
                  <button
                    type="button"
                    onClick={handleCancelEditLoan}
                    className="text-[10px] font-bold text-red-500 hover:text-red-700 hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Person Name */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Person Name (Kisi ka naam)</span>
                  <input
                    type="text"
                    required
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="e.g. Asif Sahab, Kashif"
                    className="p-2.5 bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700 text-slate-800 dark:text-slate-100"
                  />
                </div>

                {/* Amount with currency selection always on the right */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Amount & Currency</span>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full pl-2.5 pr-8 py-2.5 bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700 text-slate-800 dark:text-slate-100"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-450 font-bold text-xs pointer-events-none select-none font-sans">
                        {loanCurrency}
                      </span>
                    </div>

                    <select
                      value={loanCurrency}
                      onChange={(e) => setLoanCurrency(e.target.value)}
                      className="px-2 py-2.5 bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-750 dark:text-slate-200 cursor-pointer focus:outline-none"
                    >
                      <option value="€" className="dark:bg-slate-900">€</option>
                      <option value="$" className="dark:bg-slate-900">$</option>
                      <option value="£" className="dark:bg-slate-900">£</option>
                      <option value="₨" className="dark:bg-slate-900">₨</option>
                    </select>
                  </div>
                </div>

                {/* Type Selection */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Qarz Direction (Status)</span>
                  <div className="grid grid-cols-2 gap-1 bg-white/80 dark:bg-slate-900/40 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setLoanType('lent')}
                      className={`py-1.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer ${
                        loanType === 'lent' 
                          ? 'bg-amber-600 text-white shadow-xs' 
                          : 'text-slate-650 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      Dena Hai (Lend)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoanType('borrowed')}
                      className={`py-1.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer ${
                        loanType === 'borrowed' 
                          ? 'bg-indigo-600 text-white shadow-xs' 
                          : 'text-slate-650 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      Lena Hai (Borrow)
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Note */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Details Memo (Notes)</span>
                  <input
                    type="text"
                    value={loanNotes}
                    onChange={(e) => setLoanNotes(e.target.value)}
                    placeholder="e.g. Help for sibling or medical reason..."
                    className="p-2.5 bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700 text-slate-800 dark:text-slate-100"
                  />
                </div>

                {/* Submit button */}
                <div className="flex flex-col justify-end">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    type="submit"
                    className={`w-full py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                      editingLoanId
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : 'bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 shadow-sm'
                    }`}
                  >
                    {editingLoanId ? <Edit3 size={14} /> : <Plus size={14} />}
                    <span>{editingLoanId ? 'Save Qarz Changes' : 'Post & Record Qarz'}</span>
                  </motion.button>
                </div>
              </div>
            </form>
          </div>

        </div>

        {/* COL 2: CHARITY ALLAH KI RAH MAIN REGISTRY (4-cols wide) */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* Charity Goal Ring Container */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 shadow-lg flex flex-col items-center text-center space-y-4 relative overflow-hidden transition-all text-slate-800 dark:text-slate-100">
            <div className="absolute top-2 right-2">
              <Sparkles size={14} className="text-emerald-500 animate-spin transition-all" />
            </div>

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-lg">
                <Heart size={10} />
                Allah ki Rah main (Charity)
              </span>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Monthly Blessing Target</h3>
            </div>

            {/* Circular Gauge SVG */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="52"
                  stroke="rgba(200, 200, 200, 0.15)"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="52"
                  stroke="#10B981"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={2 * Math.PI * 52 * (1 - Math.min(statsSummary.charityPct, 100) / 100)}
                  strokeLinecap="round"
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-xl font-black text-slate-950 dark:text-white font-mono">
                  {Math.round(statsSummary.charityPct)}%
                </span>
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase">Achieved</span>
              </div>
            </div>

            {/* Charity goal status text */}
            <div className="space-y-1.5 w-full">
              <div className="flex justify-between items-center text-xs font-mono font-bold text-slate-500 dark:text-slate-400 px-1">
                <span>Spent: {statsSummary.curMonthCharity} €</span>
                <span>Goal: {monthlyCharityGoal} €</span>
              </div>
              
              <div className="bg-slate-50/50 dark:bg-slate-950/45 border border-slate-100/50 dark:border-slate-800/60 p-2.5 rounded-2xl text-left text-[11px] text-slate-650 dark:text-slate-300">
                <p className="font-bold text-slate-700 dark:text-slate-200">All-Time Invested with Allah:</p>
                <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono">
                  {statsSummary.allTimeCharity.toLocaleString()} €
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-none mt-1">This never reduces wealth but multiplies reward!</p>
              </div>

              {/* Edit Goal Input */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-850 pt-3 mt-1">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Edit Target Goal:</span>
                <input
                  type="number"
                  value={monthlyCharityGoal}
                  onChange={(e) => handleSaveGoal(Number(e.target.value))}
                  className="w-16 p-1 bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-xs font-bold text-slate-700 dark:text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Visual Islamic motivational quote cards */}
          <div className="bg-gradient-to-br from-indigo-900 to-emerald-950 text-white rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden">
            <div className="absolute top-2 right-2 text-emerald-300">
              <Gift size={24} className="opacity-10" />
            </div>

            <p className="text-xs font-medium text-emerald-200 leading-relaxed font-sans italic">
              "{ISLAMIC_CHARITY_QUOTES[qIndex]?.text}"
            </p>
            <p className="text-[10px] text-slate-300 text-right font-mono font-bold uppercase tracking-wider">
              — {ISLAMIC_CHARITY_QUOTES[qIndex]?.source}
            </p>

            <button
              type="button"
              onClick={() => setQIndex((qIndex + 1) % ISLAMIC_CHARITY_QUOTES.length)}
              className="text-[9px] font-mono tracking-wide text-emerald-400 hover:text-white underline cursor-pointer select-none"
            >
              Next Inspiring Verses / Hadith ➔
            </button>
          </div>

          {/* Quick Register Charity spent */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-5 shadow-lg space-y-4 text-slate-800 dark:text-slate-100 transition-all">
            <div className="flex justify-between items-center">
              <h4 className="font-extrabold text-slate-950 dark:text-white text-sm flex items-center gap-1.5">
                <Gift size={16} className="text-emerald-500" />
                <span>{editingCharityId ? '📝 Edit Charity Record' : 'Log Spent in Allah\'s Path'}</span>
              </h4>
              {editingCharityId && (
                <button
                  type="button"
                  onClick={handleCancelEditCharity}
                  className="text-[10px] font-bold text-red-500 hover:text-red-700 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Quickly post charity helpers, Sadqah, or relative assistance to cash book.</p>

            <form onSubmit={handleLogCharity} className="space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={charityAmt}
                    onChange={(e) => setCharityAmt(e.target.value)}
                    placeholder="Charity Amount"
                    className="w-full pl-3 pr-8 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700 text-slate-800 dark:text-slate-100"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 font-bold text-xs pointer-events-none select-none font-sans">
                    {charityCurrency}
                  </span>
                </div>

                <select
                  value={charityCurrency}
                  onChange={(e) => setCharityCurrency(e.target.value)}
                  className="px-2 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none"
                >
                  <option value="€" className="dark:bg-slate-900">€</option>
                  <option value="$" className="dark:bg-slate-900">$</option>
                  <option value="£" className="dark:bg-slate-900">£</option>
                  <option value="₨" className="dark:bg-slate-900">₨</option>
                </select>
              </div>

              {/* Charity Note */}
              <input
                type="text"
                value={charityNote}
                onChange={(e) => setCharityNote(e.target.value)}
                placeholder="Where spent? (Miskeen help, Sadqah, Relative)"
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700 text-slate-800 dark:text-slate-100"
              />

              <button
                type="submit"
                className={`w-full py-2.5 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  editingCharityId 
                    ? 'bg-amber-600 hover:bg-amber-700' 
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {editingCharityId ? <Edit3 size={14} /> : <CheckCircle size={14} />}
                <span>{editingCharityId ? 'Update Charity Deed ➔' : 'Post Charity ➔'}</span>
              </button>
            </form>
          </div>

          {/* Charity timeline records */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-5 shadow-lg space-y-3 text-slate-800 dark:text-slate-100 transition-all">
            <h4 className="font-extrabold text-slate-950 dark:text-white text-xs tracking-wider uppercase">Recent Welfare Deeds</h4>
            
            {charityTransactions.length === 0 ? (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">No registered Charity entries yet. Start with Allah's name!</p>
            ) : (
              <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                {charityTransactions.slice(0, 4).map((tx) => (
                  <div key={tx.id} className="p-2.5 border border-slate-100/40 dark:border-slate-800/40 rounded-xl bg-emerald-50/10 dark:bg-emerald-950/10 flex justify-between items-center text-xs group hover:border-emerald-200 transition-all">
                    <div className="truncate pr-1 flex-1 min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100 truncate" title={tx.notes}>{tx.notes || 'Allah ki Rah main Kharch'}</p>
                      <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono font-bold uppercase tracking-wider">{tx.date}</p>
                    </div>
                    <div className="flex items-center gap-2 pr-0.5 shrink-0">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        -{tx.amount.toFixed(2)} {tx.currency || '€'}
                      </span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {deleteConfirmCharityId === tx.id ? (
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-md border border-slate-100 dark:border-slate-805">
                            <button
                              onClick={() => {
                                onDeleteTransaction(tx.id);
                                setDeleteConfirmCharityId(null);
                              }}
                              type="button"
                              className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[9px] font-black cursor-pointer transition-colors"
                              title="Delete Charity Entry"
                            >
                              Sure?
                            </button>
                            <button
                              onClick={() => setDeleteConfirmCharityId(null)}
                              type="button"
                              className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded text-[9px] font-bold cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEditCharity(tx)}
                              type="button"
                              className="p-1 bg-white dark:bg-slate-900 hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 rounded-md cursor-pointer transition-colors"
                              title="Edit Charity Entry"
                            >
                              <Edit3 size={11} />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmCharityId(tx.id)}
                              type="button"
                              className="p-1 bg-white dark:bg-slate-900 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md cursor-pointer transition-colors"
                              title="Delete Charity Entry"
                            >
                              <Trash2 size={11} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
