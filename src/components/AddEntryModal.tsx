import React, { useState, useEffect, useRef } from 'react';
import { Transaction, Category, TransactionType } from '../types';
import { X, Calendar, Tag, FileText, Sparkles, AlertCircle, Loader2, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CategoryIcon from './CategoryIcon';

interface AddEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSave: (entry: Omit<Transaction, 'id'>) => void;
  initialEntry?: Transaction | null;
  forcedType?: TransactionType | null; // For direct +CASH IN or -CASH OUT clicks
  paymentModes?: string[];
  bookCurrency?: string;
}

export default function AddEntryModal({
  isOpen,
  onClose,
  categories,
  onSave,
  initialEntry = null,
  forcedType = null,
  paymentModes = ['Cash', 'Bank Trans', 'Mobile Pay'],
  bookCurrency = 'Pkr'
}: AddEntryModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(() => {
    let c = bookCurrency || 'Pkr';
    if (c === '₨' || c === 'Rs' || c?.toLowerCase() === 'pkr') c = 'Pkr';
    if (c === '€' || c?.toLowerCase() === 'euro') c = 'Euro';
    return c;
  });
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  
  // Dynamic Payment Modes State
  const [paymentCategory, setPaymentCategory] = useState<'Cash' | 'Bank Trans' | 'Mobile Pay'>('Cash');

  // Custom banks list
  const [bankList, setBankList] = useState<string[]>(() => {
    const stored = localStorage.getItem('smart_cashbook_custom_banks');
    if (stored) {
      try { return JSON.parse(stored); } catch (e) {}
    }
    return ['HBL', 'Meezan Bank', 'Bank Alfalah', 'MCB', 'Allied Bank', 'Standard Chartered'];
  });
  const [selectedBank, setSelectedBank] = useState<string>('HBL');
  const [isAddingBank, setIsAddingBank] = useState(false);
  const [newBankInput, setNewBankInput] = useState('');

  // Custom mobile wallets list
  const [mobileList, setMobileList] = useState<string[]>(() => {
    const stored = localStorage.getItem('smart_cashbook_custom_mobiles');
    if (stored) {
      try { return JSON.parse(stored); } catch (e) {}
    }
    return ['Jazz Cash', 'Easy Paisa', 'SadaPay', 'NayaPay', 'UPaisa'];
  });
  const [selectedMobile, setSelectedMobile] = useState<string>('Jazz Cash');
  const [isAddingMobile, setIsAddingMobile] = useState(false);
  const [newMobileInput, setNewMobileInput] = useState('');

  const [error, setError] = useState('');

  // AI Category Autodetect states
  const [isDetecting, setIsDetecting] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{ categoryName: string; confidence: number } | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize form if editing or when opened with forced type
  useEffect(() => {
    if (initialEntry) {
      setType(initialEntry.type);
      setAmount(String(initialEntry.amount));
      setCategory(initialEntry.category);
      setDate(initialEntry.date);
      setTime(initialEntry.time || '');
      setNotes(initialEntry.notes || '');
      let cur = initialEntry.currency || bookCurrency || 'Pkr';
      if (cur === '₨' || cur === 'Rs' || cur?.toLowerCase() === 'pkr') cur = 'Pkr';
      if (cur === '€' || cur?.toLowerCase() === 'euro') cur = 'Euro';
      setCurrency(cur);
      
      const pm = initialEntry.paymentMode || 'Cash';
      if (pm.startsWith('Bank') || pm.includes('Transfer') || pm === 'Online') {
        setPaymentCategory('Bank Trans');
        const extracted = pm.includes(':') ? pm.split(':')[1].trim() : (pm === 'Bank Trans' ? 'HBL' : pm);
        const bName = extracted || 'HBL';
        setSelectedBank(bName);
        if (bName !== 'HBL' && !bankList.includes(bName)) {
          setBankList(prev => [...prev, bName]);
        }
      } else if (pm.startsWith('Mobile')) {
        setPaymentCategory('Mobile Pay');
        const extracted = pm.includes(':') ? pm.split(':')[1].trim() : (pm === 'Mobile Pay' ? 'Jazz Cash' : pm);
        const mName = extracted || 'Jazz Cash';
        setSelectedMobile(mName);
        if (mName !== 'Jazz Cash' && !mobileList.includes(mName)) {
          setMobileList(prev => [...prev, mName]);
        }
      } else {
        setPaymentCategory('Cash');
      }
    } else {
      resetForm();
      if (forcedType) {
        setType(forcedType);
      }
    }
  }, [initialEntry, isOpen, forcedType]);

  // Set default category when type or category array updates
  useEffect(() => {
    if (!initialEntry && categories.length > 0) {
      const filtered = categories.filter((c) => c.type === type);
      if (filtered.length > 0) {
        setCategory(filtered[0].name);
      }
    }
  }, [type, categories, initialEntry]);

  // Real-time AI Classification effect
  useEffect(() => {
    if (initialEntry) return; // Disable AI overwrite when manual editing
    if (notes.trim().length < 3) {
      setAiSuggestion(null);
      return;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(async () => {
      setIsDetecting(true);
      try {
        const response = await fetch('/api/classify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            notes: notes.trim(),
            categories: categories.filter((c) => c.type === type)
          })
        });
        const data = await response.json();
        if (data && data.categoryName) {
          setAiSuggestion({
            categoryName: data.categoryName,
            confidence: data.confidence
          });
        }
      } catch (err) {
        console.error('Failure detecting category:', err);
      } finally {
        setIsDetecting(false);
      }
    }, 600); // 600ms typing debounce

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [notes, type, categories, initialEntry]);

  const resetForm = () => {
    setType('expense');
    setAmount('');
    let c = bookCurrency || 'Pkr';
    if (c === '₨' || c === 'Rs' || c?.toLowerCase() === 'pkr') c = 'Pkr';
    if (c === '€' || c?.toLowerCase() === 'euro') c = 'Euro';
    setCurrency(c);
    const firstExpense = categories.find((c) => c.type === 'expense');
    setCategory(firstExpense ? firstExpense.name : '');
    setDate(new Date().toISOString().split('T')[0]);
    
    // Set current time in hh:mm am/pm format
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    setTime(`${hours}:${minutes} ${ampm}`);
    
    setNotes('');
    setPaymentCategory('Cash');
    setSelectedBank(bankList[0] || 'HBL');
    setSelectedMobile(mobileList[0] || 'Jazz Cash');
    setIsAddingBank(false);
    setIsAddingMobile(false);
    setNewBankInput('');
    setNewMobileInput('');
    setError('');
    setAiSuggestion(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please provide a valid numeric amount greater than zero.');
      return;
    }

    if (!category) {
      setError('Please select/add a category before saving.');
      return;
    }

    let finalPaymentMode = 'Cash';
    if (paymentCategory === 'Bank Trans') {
      let activeB = selectedBank || 'HBL';
      if (isAddingBank && newBankInput.trim()) {
        const trimmed = newBankInput.trim();
        if (!bankList.includes(trimmed)) {
          const updated = [...bankList, trimmed];
          setBankList(updated);
          localStorage.setItem('smart_cashbook_custom_banks', JSON.stringify(updated));
        }
        activeB = trimmed;
      }
      finalPaymentMode = `Bank Trans: ${activeB}`;
    } else if (paymentCategory === 'Mobile Pay') {
      let activeM = selectedMobile || 'Jazz Cash';
      if (isAddingMobile && newMobileInput.trim()) {
        const trimmed = newMobileInput.trim();
        if (!mobileList.includes(trimmed)) {
          const updated = [...mobileList, trimmed];
          setMobileList(updated);
          localStorage.setItem('smart_cashbook_custom_mobiles', JSON.stringify(updated));
        }
        activeM = trimmed;
      }
      finalPaymentMode = `Mobile Pay: ${activeM}`;
    } else {
      finalPaymentMode = 'Cash';
    }

    onSave({
      date,
      time,
      amount: parsedAmount,
      category,
      type,
      notes: notes.trim(),
      currency,
      paymentMode: finalPaymentMode
    });

    resetForm();
    onClose();
  };

  const applyAiSuggestion = () => {
    if (aiSuggestion) {
      setCategory(aiSuggestion.categoryName);
      setAiSuggestion(null);
    }
  };

  const filteredCategories = categories.filter((c) => c.type === type);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
        />

        {/* Modal Sheet body styled after dark theme */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-lg bg-[#1e2230] border border-[#2d3247] rounded-3xl shadow-2xl p-6 overflow-hidden z-10 transition-all text-slate-100"
        >
          {/* Main Form Header bar */}
          <div className="flex justify-between items-center mb-6 border-b border-[#2d3247] pb-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                {initialEntry ? 'Edit Ledger Record' : `New Entry: ${type === 'income' ? 'Cash In' : 'Cash Out'}`}
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${type === 'income' ? 'bg-[#1fb887]/20 text-[#1fb887]' : 'bg-[#ea5d5d]/20 text-[#ea5d5d]'}`}>
                  {type === 'income' ? 'Credit' : 'Debit'}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Define your inbound income or standard expense outflow details</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full cursor-pointer transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-950/30 text-[#ea5d5d] rounded-xl text-xs font-semibold mb-4 border border-red-900/30">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Toggle Income / Expense Selector with animations */}
            <div className="flex bg-[#13151f] p-1 rounded-xl border border-[#2d3247]">
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  type === 'expense'
                    ? 'bg-[#ea5d5d] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cash Out (- Expense)
              </button>
              <button
                type="button"
                onClick={() => setType('income')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  type === 'income'
                    ? 'bg-[#1fb887] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cash In (+ Income)
              </button>
            </div>

            {/* Amount & Date Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Amount Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 tracking-wide uppercase">Amount</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold select-none">
                    {currency}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-14 pr-3 py-2 bg-[#13151f] border border-[#2d3247] focus:bg-[#151926] focus:border-slate-400 rounded-xl text-sm font-bold text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Date Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 tracking-wide uppercase">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#13151f] border border-[#2d3247] focus:bg-[#151926] focus:border-slate-400 rounded-xl text-sm font-medium text-white focus:outline-none"
                />
              </div>
            </div>

            {/* Custom Remark with Smart dynamic AI trigger feedback */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-400 tracking-wide uppercase">Custom Remark</label>
              <div className="relative">
                <FileText size={15} className="absolute left-3 top-3 text-slate-400" />
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Cement aur raet ki bori khareedi"
                  rows={2}
                  className="w-full pl-9 pr-3 py-2 bg-[#13151f] border border-[#2d3247] focus:bg-[#151926] focus:border-slate-400 rounded-xl text-sm font-medium text-white focus:outline-none resize-none"
                />
              </div>

              {/* AI auto classification HUD loader */}
              <div className="min-h-[24px]">
                <AnimatePresence>
                  {isDetecting && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-1.5 text-[10px] text-indigo-400 font-mono font-bold uppercase tracking-wider"
                    >
                      <Loader2 size={11} className="animate-spin text-indigo-400" />
                      <span>AI classifying notes...</span>
                    </motion.div>
                  )}

                  {!isDetecting && aiSuggestion && aiSuggestion.categoryName !== category && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      onClick={applyAiSuggestion}
                      className="flex items-center justify-between p-2 bg-[#13151f] hover:bg-[#1d2030] border border-indigo-500/20 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-indigo-300 font-medium">
                        <Sparkles size={12} className="text-indigo-400 animate-bounce" />
                        <span>AI Suggests: <strong className="font-extrabold">{aiSuggestion.categoryName}</strong></span>
                      </div>
                      <span className="text-[9px] bg-indigo-600 text-white px-2 py-0.5 rounded-md font-mono font-black uppercase">Approve</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Payment Channel Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 tracking-wide uppercase font-mono">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Cash', 'Bank Trans', 'Mobile Pay'] as const).map((cat) => {
                  const isSelected = paymentCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setPaymentCategory(cat);
                        setIsAddingBank(false);
                        setIsAddingMobile(false);
                      }}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer select-none truncate flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#3b82f6] border-[#60a5fa] text-white shadow-[0_0_15px_rgba(59,130,246,0.4)]'
                          : 'bg-[#13151f] border-[#2d3247] text-slate-400 hover:text-white hover:border-[#404764]'
                      }`}
                    >
                      <CreditCard size={14} className={isSelected ? 'text-white shrink-0' : 'text-slate-500 shrink-0'} />
                      <span className="truncate">{cat}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Bank Account Sub-selector */}
              <AnimatePresence>
                {paymentCategory === 'Bank Trans' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1 p-3 bg-[#131826] border border-blue-500/40 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-blue-300 font-mono uppercase tracking-wider">
                          Select Bank Account
                        </span>
                      </div>

                      <select
                        value={isAddingBank ? '___NEW___' : selectedBank}
                        onChange={(e) => {
                          if (e.target.value === '___NEW___') {
                            setIsAddingBank(true);
                          } else {
                            setIsAddingBank(false);
                            setSelectedBank(e.target.value);
                          }
                        }}
                        className="w-full bg-[#1e2230] text-slate-100 border border-blue-500/40 px-3 py-2 text-xs font-bold rounded-xl focus:outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
                      >
                        {bankList.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                        <option value="___NEW___" className="font-extrabold text-cyan-400">+ Add Custom Bank Entry...</option>
                      </select>

                      {isAddingBank && (
                        <div className="flex gap-2 pt-0.5 animate-fadeIn">
                          <input
                            type="text"
                            placeholder="Type Bank Name (e.g. Meezan Bank)"
                            value={newBankInput}
                            onChange={(e) => setNewBankInput(e.target.value)}
                            className="flex-1 bg-[#1e2230] text-white border border-cyan-400 rounded-xl px-3 py-1.5 text-xs font-bold placeholder-slate-500 focus:outline-none shadow-md"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const trimmed = newBankInput.trim();
                                if (trimmed) {
                                  if (!bankList.includes(trimmed)) {
                                    const updated = [...bankList, trimmed];
                                    setBankList(updated);
                                    localStorage.setItem('smart_cashbook_custom_banks', JSON.stringify(updated));
                                  }
                                  setSelectedBank(trimmed);
                                  setNewBankInput('');
                                  setIsAddingBank(false);
                                }
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newBankInput.trim();
                              if (trimmed) {
                                if (!bankList.includes(trimmed)) {
                                  const updated = [...bankList, trimmed];
                                  setBankList(updated);
                                  localStorage.setItem('smart_cashbook_custom_banks', JSON.stringify(updated));
                                }
                                setSelectedBank(trimmed);
                                setNewBankInput('');
                                setIsAddingBank(false);
                              }
                            }}
                            className="bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black px-3.5 py-1.5 rounded-xl text-xs cursor-pointer shadow-md active:scale-95 transition-all"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Dynamic Mobile Wallet Sub-selector */}
                {paymentCategory === 'Mobile Pay' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1 p-3 bg-[#111e26] border border-cyan-500/40 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cyan-300 font-mono uppercase tracking-wider">
                          Select Mobile Wallet
                        </span>
                      </div>

                      <select
                        value={isAddingMobile ? '___NEW___' : selectedMobile}
                        onChange={(e) => {
                          if (e.target.value === '___NEW___') {
                            setIsAddingMobile(true);
                          } else {
                            setIsAddingMobile(false);
                            setSelectedMobile(e.target.value);
                          }
                        }}
                        className="w-full bg-[#1e2230] text-slate-100 border border-cyan-500/40 px-3 py-2 text-xs font-bold rounded-xl focus:outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
                      >
                        {mobileList.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                        <option value="___NEW___" className="font-extrabold text-cyan-400">+ Add Custom Wallet Entry...</option>
                      </select>

                      {isAddingMobile && (
                        <div className="flex gap-2 pt-0.5 animate-fadeIn">
                          <input
                            type="text"
                            placeholder="Type Wallet Name (e.g. Jazz Cash)"
                            value={newMobileInput}
                            onChange={(e) => setNewMobileInput(e.target.value)}
                            className="flex-1 bg-[#1e2230] text-white border border-cyan-400 rounded-xl px-3 py-1.5 text-xs font-bold placeholder-slate-500 focus:outline-none shadow-md"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const trimmed = newMobileInput.trim();
                                if (trimmed) {
                                  if (!mobileList.includes(trimmed)) {
                                    const updated = [...mobileList, trimmed];
                                    setMobileList(updated);
                                    localStorage.setItem('smart_cashbook_custom_mobiles', JSON.stringify(updated));
                                  }
                                  setSelectedMobile(trimmed);
                                  setNewMobileInput('');
                                  setIsAddingMobile(false);
                                }
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newMobileInput.trim();
                              if (trimmed) {
                                if (!mobileList.includes(trimmed)) {
                                  const updated = [...mobileList, trimmed];
                                  setMobileList(updated);
                                  localStorage.setItem('smart_cashbook_custom_mobiles', JSON.stringify(updated));
                                }
                                setSelectedMobile(trimmed);
                                setNewMobileInput('');
                                setIsAddingMobile(false);
                              }
                            }}
                            className="bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black px-3.5 py-1.5 rounded-xl text-xs cursor-pointer shadow-md active:scale-95 transition-all"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Custom Category Section */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-400 tracking-wide uppercase font-mono">Category / Category Class</label>
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Write custom category (e.g. Material, Labor, Fuel, Others)"
                className="w-full px-3 py-2 bg-[#13151f] border border-[#2d3247] focus:bg-[#151926] focus:border-slate-400 rounded-xl text-sm font-medium text-white focus:outline-none placeholder-slate-600 transition-colors"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t border-[#2d3247]">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="px-4 py-2 bg-transparent border border-[#2d3247] text-slate-400 hover:text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-600 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                {initialEntry ? 'Save Changes' : 'Record Entry'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
