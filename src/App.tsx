import React, { useState, useEffect, useMemo, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { Transaction, Category, TransactionType, Cashbook } from './types';
import { DEFAULT_CATEGORIES, INITIAL_TRANSACTIONS } from './defaultData';
import CategoryIcon from './components/CategoryIcon';
import AddEntryModal from './components/AddEntryModal';
import CategoriesManager from './components/CategoriesManager';
import FinancialReport from './components/FinancialReport';
import WelfareUdhaarManager from './components/WelfareUdhaarManager';
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Search, 
  Filter, 
  Trash2, 
  Edit3, 
  Pen,
  Star,
  BookOpen, 
  PieChart, 
  Settings, 
  HelpCircle, 
  X, 
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Heart,
  Coins,
  ArrowLeft,
  ArrowUpDown,
  UserPlus,
  FileSpreadsheet,
  MoreVertical,
  Check,
  RotateCcw,
  Sliders,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  Download,
  Mic,
  Volume2,
  Bookmark,
  Building,
  Info,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab ] = useState<'cashbooks' | 'welfare' | 'help' | 'settings'>('cashbooks');
  const [activeBookId, setActiveBookId] = useState<string | null>(() => {
    return localStorage.getItem('smart_active_book') || null;
  });
  const [showMainMenuDropdown, setShowMainMenuDropdown] = useState(false);
  const [showTitleDropdown, setShowTitleDropdown] = useState(false);

  // Username custom state inline edit
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem('smart_ledger_username') || 'Usman';
  });
  const [isEditingUserName, setIsEditingUserName] = useState<boolean>(false);
  const [editUserNameValue, setEditUserNameValue] = useState<string>(userName);

  // Manual Reordering states
  const [isReorderMode, setIsReorderMode] = useState<boolean>(false);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [activeLongPressId, setActiveLongPressId] = useState<string | null>(null);

  const startLongPress = (id: string) => {
    if (isReorderMode) return;
    longPressTimeoutRef.current = setTimeout(() => {
      setIsReorderMode(true);
      if (navigator.vibrate) {
        navigator.vibrate(100);
      }
    }, 600);
    setActiveLongPressId(id);
  };

  const endLongPress = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    setActiveLongPressId(null);
  };

  const shiftBookById = (id: string, direction: 'up' | 'down') => {
    const mainIndex = books.findIndex(b => b.id === id);
    if (mainIndex === -1) return;
    const newBooks = [...books];
    if (direction === 'up' && mainIndex > 0) {
      const temp = newBooks[mainIndex];
      newBooks[mainIndex] = newBooks[mainIndex - 1];
      newBooks[mainIndex - 1] = temp;
    } else if (direction === 'down' && mainIndex < newBooks.length - 1) {
      const temp = newBooks[mainIndex];
      newBooks[mainIndex] = newBooks[mainIndex + 1];
      newBooks[mainIndex + 1] = temp;
    }
    setBooks(newBooks);
    localStorage.setItem('smart_cashbook_books', JSON.stringify(newBooks));
  };

  // Multiple Books State
  const [books, setBooks] = useState<Cashbook[]>(() => {
    const stored = localStorage.getItem('smart_cashbook_books');
    if (stored) return JSON.parse(stored);
    return [
      { id: 'book-1', name: 'Rana Iqbal Points', createdAt: '2024-03-24', updatedAt: '2024-06-29', currency: '₨' },
      { id: 'book-2', name: 'Umar Sattar', createdAt: '2024-03-25', updatedAt: '2024-06-29', currency: '₨' }
    ];
  });
  const [bookSearchQuery, setBookSearchQuery] = useState('');
  const [showBookSearch, setShowBookSearch] = useState(false);
  const [bookSortOrder, setBookSortOrder] = useState<'updated' | 'name' | 'balance'>('updated');

  // Payment Modes State (Screenshot 4)
  const [paymentModes, setPaymentModes] = useState<string[]>(() => {
    const stored = localStorage.getItem('smart_cashbook_modes');
    if (stored) {
      const parsed = JSON.parse(stored);
      // Migrate if old defaults contain Online/Bank or are not exactly Cash and Card/Transfer
      if (parsed.includes('Online') || parsed.includes('Bank') || parsed.length !== 2) {
        const migrated = ['Cash', 'Card/Transfer'];
        localStorage.setItem('smart_cashbook_modes', JSON.stringify(migrated));
        return migrated;
      }
      return parsed;
    }
    const defaultModes = ['Cash', 'Card/Transfer'];
    localStorage.setItem('smart_cashbook_modes', JSON.stringify(defaultModes));
    return defaultModes;
  });
  const [showPaymentField, setShowPaymentField] = useState(true);
  const [requirePaymentField, setRequirePaymentField] = useState(false);
  const [newModeName, setNewModeName] = useState('');
  const [showAddModeInput, setShowAddModeInput] = useState(false);

  // Business Selector details
  const [activeBusiness, setActiveBusiness] = useState<'Personal' | 'Business' | 'Shop'>('Personal');
  const [showBusinessDropdown, setShowBusinessDropdown] = useState(false);

  // Ledger State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalForcedType, setModalForcedType] = useState<TransactionType | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deleteConfirmTxId, setDeleteConfirmTxId] = useState<string | null>(null);
  const [isNewBookModalOpen, setIsNewBookModalOpen] = useState(false);
  const [newBookName, setNewBookName] = useState('');
  const [bookToDelete, setBookToDelete] = useState<any | null>(null);
  const [deleteConfirmationName, setDeleteConfirmationName] = useState('');
  const [bookToReset, setBookToReset] = useState<Cashbook | null>(null);
  const [resetConfirmationName, setResetConfirmationName] = useState('');
  const [bookToRename, setBookToRename] = useState<Cashbook | null>(null);
  const [renameBookValue, setRenameBookValue] = useState('');

  // PWA Install State & Event Trackers
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPWACompanionBanner, setShowPWACompanionBanner] = useState<boolean>(() => {
    return sessionStorage.getItem('pwa_dismissed') !== 'true';
  });
  const [fallbackToastMessage, setFallbackToastMessage] = useState<string | null>(null);

  // Voice Recognition assistant simulator state
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [voiceQuery, setVoiceQuery] = useState('');
  const [voiceLogMessage, setVoiceLogMessage] = useState('Listening... Speak a ledger entry in Urdu or English.');
  const [isListeningActive, setIsListeningActive] = useState(false);

  // Report Modal toggle 
  const [showReportOverlay, setShowReportOverlay] = useState(false);

  // Screen 3 Filter Drawer State (Screenshots 3)
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [activeFilterCategory, setActiveFilterCategory] = useState<'Date' | 'Entry Type' | 'Category' | 'Payment Mode'>('Date');
  
  // Active selected filters
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('All Time'); // All Time, Today, Yesterday, This Month, Last Month, Single Day
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('All'); // All, Cash In, Cash Out
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All'); 
  const [selectedPaymentFilter, setSelectedPaymentFilter] = useState<string>('All');
  const [customSearchQuery, setCustomSearchQuery] = useState('');
  const [showBookTxSearch, setShowBookTxSearch] = useState(false);
  const [showFilterDropdownMenu, setShowFilterDropdownMenu] = useState(false);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  // Local storage structures loading
  useEffect(() => {
    const storedTxs = localStorage.getItem('smart_cashbook_txs');
    const storedCats = localStorage.getItem('smart_cashbook_cats');

    if (storedTxs) {
      let txs = JSON.parse(storedTxs);
      let migrated = false;
      txs = txs.map((t: any) => {
        if (t.paymentMode === 'Online' || t.paymentMode === 'Bank') {
          migrated = true;
          return { ...t, paymentMode: 'Card/Transfer' };
        }
        return t;
      });
      setTransactions(txs);
      if (migrated) {
        localStorage.setItem('smart_cashbook_txs', JSON.stringify(txs));
      }
    } else {
      setTransactions(INITIAL_TRANSACTIONS);
      localStorage.setItem('smart_cashbook_txs', JSON.stringify(INITIAL_TRANSACTIONS));
    }

    if (storedCats) {
      setCategories(JSON.parse(storedCats));
    } else {
      setCategories(DEFAULT_CATEGORIES);
      localStorage.setItem('smart_cashbook_cats', JSON.stringify(DEFAULT_CATEGORIES));
    }
  }, []);

  // Listen to browser-native installation suggestions & PWA setup lifecycle
  useEffect(() => {
    const handleBeforePrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowPWACompanionBanner(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforePrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforePrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handlePWAInstallTrigger = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowPWACompanionBanner(false);
      }
    } else {
      setFallbackToastMessage("Direct automatic install works instantly on Android Chrome. For other systems/browsers, please choose 'Install app' or 'Add to Home screen' from your browser's menu option (Chrome: triple-dots, Safari: Share button).");
      setTimeout(() => {
        setFallbackToastMessage(null);
      }, 7000);
    }
  };

  // Backups / synchronizers
  const syncTransactions = (newTxs: Transaction[]) => {
    setTransactions(newTxs);
    localStorage.setItem('smart_cashbook_txs', JSON.stringify(newTxs));

    // Update book timestamp
    if (activeBookId) {
      const updated = books.map(b => b.id === activeBookId ? { ...b, updatedAt: new Date().toISOString() } : b);
      setBooks(updated);
      localStorage.setItem('smart_cashbook_books', JSON.stringify(updated));
    }
  };

  const syncCategories = (newCats: Category[]) => {
    setCategories(newCats);
    localStorage.setItem('smart_cashbook_cats', JSON.stringify(newCats));
  };

  const handleActiveBookSelect = (id: string | null) => {
    setActiveBookId(id);
    if (id) {
      localStorage.setItem('smart_active_book', id);
    } else {
      localStorage.removeItem('smart_active_book');
    }
  };

  // State Mutators
  const handleAddTransaction = (entry: Omit<Transaction, 'id'>) => {
    let targetBookId = activeBookId;
    if (!targetBookId) {
      if (books.length > 0) {
        targetBookId = books[0].id;
      } else {
        const defaultBook: Cashbook = {
          id: 'book-' + Date.now(),
          name: 'General Cashbook',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        const updatedBooks = [defaultBook];
        setBooks(updatedBooks);
        localStorage.setItem('smart_books', JSON.stringify(updatedBooks));
        targetBookId = defaultBook.id;
      }
    }

    const newTx: Transaction = {
      ...entry,
      bookId: targetBookId,
      id: 'tx-' + Date.now()
    };
    syncTransactions([newTx, ...transactions]);

    if (!activeBookId) {
      handleActiveBookSelect(targetBookId);
    }
  };

  const handleUpdateTransaction = (entry: Omit<Transaction, 'id'>) => {
    if (!editingTransaction) return;
    const updatedTxs = transactions.map((t) => 
      t.id === editingTransaction.id ? { ...entry, id: t.id, bookId: t.bookId } : t
    );
    syncTransactions(updatedTxs);
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
    setDeleteConfirmTxId(id);
  };

  const handleActualDeleteTransaction = (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    syncTransactions(updated);
    setDeleteConfirmTxId(null);
  };

  const handleAddCategory = (cat: Category) => {
    syncCategories([...categories, cat]);
  };

  const handleUpdateCategory = (cat: Category) => {
    const updated = categories.map((c) => (c.id === cat.id ? cat : c));
    syncCategories(updated);
  };

  const handleDeleteCategory = (id: string) => {
    const catToDelete = categories.find((c) => c.id === id);
    if (!catToDelete) return;

    const updatedCats = categories.filter((c) => c.id !== id);
    syncCategories(updatedCats);

    const updatedTxs = transactions.map((t) => {
      if (t.category === catToDelete.name) {
        return { ...t, category: 'Others' };
      }
      return t;
    });
    syncTransactions(updatedTxs);
  };

  // Payment channel operators
  const handleAddPaymentMode = () => {
    if (!newModeName.trim()) return;
    if (paymentModes.includes(newModeName.trim())) {
      alert("Mode already exists");
      return;
    }
    const updated = [...paymentModes, newModeName.trim()];
    setPaymentModes(updated);
    localStorage.setItem('smart_cashbook_modes', JSON.stringify(updated));
    setNewModeName('');
    setShowAddModeInput(false);
  };

  const handleDeletePaymentMode = (mode: string) => {
    if (paymentModes.length <= 1) {
      alert("At least one payment mode is required");
      return;
    }
    const updated = paymentModes.filter(m => m !== mode);
    setPaymentModes(updated);
    localStorage.setItem('smart_cashbook_modes', JSON.stringify(updated));
  };

  // Book Builders
  const handleCreateBook = () => {
    if (!newBookName.trim()) return;
    const newBook: Cashbook = {
      id: 'book-' + Date.now(),
      name: newBookName.trim(),
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      currency: '₨'
    };
    const updated = [...books, newBook];
    setBooks(updated);
    localStorage.setItem('smart_cashbook_books', JSON.stringify(updated));
    setNewBookName('');
    setIsNewBookModalOpen(false);
    setActiveBookId(newBook.id);
  };

  const handleDeleteBook = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (books.length <= 1) {
      alert("Cannot delete the only cashbook. Create a new one first.");
      return;
    }
    const book = books.find(b => b.id === id);
    if (book) {
      setBookToDelete(book);
      setDeleteConfirmationName('');
    }
  };

  const handleConfirmDeleteBook = () => {
    if (!bookToDelete) return;
    if (deleteConfirmationName.trim() !== bookToDelete.name.trim()) {
      alert("Entered name does not match the cashbook name. Please type the exact name to delete.");
      return;
    }
    const id = bookToDelete.id;
    const updatedBooks = books.filter(b => b.id !== id);
    setBooks(updatedBooks);
    localStorage.setItem('smart_cashbook_books', JSON.stringify(updatedBooks));
    
    const updatedTxs = transactions.filter(t => t.bookId !== id);
    syncTransactions(updatedTxs);

    if (activeBookId === id) {
      setActiveBookId(updatedBooks[0]?.id || null);
    }
    setBookToDelete(null);
    setDeleteConfirmationName('');
  };

  const handleConfirmResetBook = () => {
    if (!bookToReset) return;
    if (resetConfirmationName.trim() !== bookToReset.name.trim()) {
      alert("Entered name does not match the cashbook name. Please type the exact name to reset entries.");
      return;
    }
    const cleared = transactions.filter(t => t.bookId !== bookToReset.id);
    syncTransactions(cleared);
    setBookToReset(null);
    setResetConfirmationName('');
  };

  const handleConfirmRenameBook = () => {
    if (!bookToRename || !renameBookValue.trim()) return;
    const updatedBooks = books.map(b => b.id === bookToRename.id ? { ...b, name: renameBookValue.trim(), updatedAt: new Date().toISOString() } : b);
    setBooks(updatedBooks);
    localStorage.setItem('smart_cashbook_books', JSON.stringify(updatedBooks));
    setBookToRename(null);
    setRenameBookValue('');
  };

  const handleResetDatabase = () => {
    localStorage.removeItem('smart_cashbook_txs');
    localStorage.removeItem('smart_cashbook_cats');
    localStorage.removeItem('smart_cashbook_books');
    localStorage.removeItem('smart_cashbook_modes');
    localStorage.removeItem('smart_active_book');
    setTransactions(INITIAL_TRANSACTIONS);
    setCategories(DEFAULT_CATEGORIES);
    setBooks([
      { id: 'book-1', name: 'Rana Iqbal Points', createdAt: '2024-03-24', updatedAt: '2024-06-29', currency: '₨' }
    ]);
    setPaymentModes(['Cash', 'Card/Transfer']);
    setActiveBookId('book-1');
    alert("Database flushed and seed records restored successfully!");
  };

  // Get active book instance
  const activeBookObj = useMemo(() => {
    return books.find(b => b.id === activeBookId) || books[0];
  }, [books, activeBookId]);

  // Compute stats for all books or active book
  const activeBookStats = useMemo(() => {
    const bookIdFilter = activeBookId || 'book-1';
    let income = 0;
    let expenses = 0;

    transactions.forEach((t) => {
      if (t.bookId === bookIdFilter || (!t.bookId && bookIdFilter === 'book-1')) {
        if (t.type === 'income') income += t.amount;
        else expenses += t.amount;
      }
    });

    return {
      totalIncome: income,
      totalExpenses: expenses,
      balance: income - expenses
    };
  }, [transactions, activeBookId]);

  // Function to calculate balance of ANY book id
  const getBookBalance = (bookId: string) => {
    let income = 0;
    let expenses = 0;
    transactions.forEach((t) => {
      if (t.bookId === bookId || (!t.bookId && bookId === 'book-1')) {
        if (t.type === 'income') income += t.amount;
        else expenses += t.amount;
      }
    });
    return income - expenses;
  };

  // Memoized directory lists for the books with Search & Sort criteria matching the liquid layout
  const filteredAndSortedBooks = useMemo(() => {
    let result = books.filter(b => {
      if (!bookSearchQuery.trim()) return true;
      return b.name.toLowerCase().includes(bookSearchQuery.toLowerCase());
    });
    return result;
  }, [books, bookSearchQuery]);

  // Filter master list of transactions inside the active book (Screenshot 1 & Screen 3 filter drawer logic)
  const filteredTimeline = useMemo(() => {
    const bookIdFilter = activeBookId || 'book-1';
    return transactions.filter((tx) => {
      // Must match active book
      const matchesBook = tx.bookId === bookIdFilter || (!tx.bookId && bookIdFilter === 'book-1');
      if (!matchesBook) return false;

      // Match Search keywords
      const matchesSearch = !customSearchQuery.trim() || 
        tx.notes?.toLowerCase().includes(customSearchQuery.toLowerCase()) ||
        tx.category.toLowerCase().includes(customSearchQuery.toLowerCase()) ||
        String(tx.amount).includes(customSearchQuery);

      if (!matchesSearch) return false;

      // Match type
      if (selectedTypeFilter === 'Cash In' && tx.type !== 'income') return false;
      if (selectedTypeFilter === 'Cash Out' && tx.type !== 'expense') return false;

      // Match Category
      if (selectedCategoryFilter !== 'All' && tx.category !== selectedCategoryFilter) return false;

      // Match Payment Mode
      if (selectedPaymentFilter !== 'All' && tx.paymentMode !== selectedPaymentFilter) return false;

      // Match Dates range
      if (selectedDateFilter === 'Today') {
        const today = new Date().toISOString().split('T')[0];
        return tx.date === today;
      }
      if (selectedDateFilter === 'Yesterday') {
        const yes = new Date();
        yes.setDate(yes.getDate() - 1);
        const yesterdayStr = yes.toISOString().split('T')[0];
        return tx.date === yesterdayStr;
      }
      if (selectedDateFilter === 'This Month') {
        const nowObj = new Date();
        const currentMonthPrefix = `${nowObj.getFullYear()}-${(nowObj.getMonth() + 1).toString().padStart(2, '0')}`;
        return tx.date.startsWith(currentMonthPrefix);
      }

      return true;
    });
  }, [transactions, activeBookId, customSearchQuery, selectedDateFilter, selectedTypeFilter, selectedCategoryFilter, selectedPaymentFilter]);

  // Group filtered transactions by Date in reverse chronological order
  const groupedTimeline = useMemo(() => {
    const groups: { [date: string]: Transaction[] } = {};
    // Sort transactions reverse-chronologically by date but chronologically within the date or time
    const sorted = [...filteredTimeline].sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return (b.time || '').localeCompare(a.time || '');
    });

    sorted.forEach((tx) => {
      if (!groups[tx.date]) {
        groups[tx.date] = [];
      }
      groups[tx.date].push(tx);
    });

    return Object.keys(groups).map((date) => ({
      date,
      entries: groups[date]
    }));
  }, [filteredTimeline]);

  // Calculate Running Balance at each step inside the filteredTimeline!
  // To show 'Balance: -23,213' next to each entry row exactly as Screenshot 1!
  const runningBalancesMap = useMemo(() => {
    // We compute running balances based on ALL transactions for the active book sorted chronologically
    const bookIdFilter = activeBookId || 'book-1';
    const bookTxs = transactions.filter(t => t.bookId === bookIdFilter || (!t.bookId && bookIdFilter === 'book-1'));
    
    // Sort oldest first to calculate running sum correctly
    const chronologicalTxs = [...bookTxs].sort((a, b) => {
      const d = a.date.localeCompare(b.date);
      if (d !== 0) return d;
      return (a.time || '').localeCompare(b.time || '');
    });

    const mapping: { [txId: string]: number } = {};
    let sum = 0;
    chronologicalTxs.forEach((tx) => {
      if (tx.type === 'income') {
        sum += tx.amount;
      } else {
        sum -= tx.amount;
      }
      mapping[tx.id] = sum;
    });

    return mapping;
  }, [transactions, activeBookId]);

  // Voice command helper simulator logic
  const handleSimulatedVoiceCommand = (phrases: string) => {
    setVoiceQuery(phrases);
    setVoiceLogMessage(`Processing: "${phrases}"`);
    setIsListeningActive(false);

    setTimeout(() => {
      // Logic parsing e.g. "Siment khareeda 20,000" or "Wages pay kiya 15,000"
      const lower = phrases.toLowerCase();
      let amountMatch = lower.match(/\d+([,.]\d+)?/);
      let parsedAmt = amountMatch ? parseFloat(amountMatch[0].replace(/,/g, '')) : 1000;
      
      let detectedType: TransactionType = 'expense';
      let detectedCategory = 'Material & Goods';
      let notesText = phrases;

      if (lower.includes('credit') || lower.includes('in') || lower.includes('jama') || lower.includes('recieved') || lower.includes('mili') || lower.includes('lia') || lower.includes('adv')) {
        detectedType = 'income';
        detectedCategory = 'Customer Advances';
      }

      if (lower.includes('siment') || lower.includes('cement') || lower.includes('bricks') || lower.includes('sariah') || lower.includes('raet') || lower.includes('material')) {
        detectedCategory = 'Material & Goods';
        notesText = phrases;
      } else if (lower.includes('labor') || lower.includes('wages') || lower.includes('dihari') || lower.includes('mazdoor')) {
        detectedCategory = 'Daily Wages';
        notesText = phrases;
      } else if (lower.includes('transport') || lower.includes('truck') || lower.includes('rent')) {
        detectedCategory = 'Transportation';
      }

      // Add to database
      handleAddTransaction({
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase(),
        amount: parsedAmt,
        category: detectedCategory,
        type: detectedType,
        notes: notesText,
        currency: '₨',
        paymentMode: 'Cash'
      });

      setVoiceLogMessage(`Success! Autogenerated ${detectedType === 'income' ? 'Cash In (+)' : 'Cash Out (-)'} record for Rs. ${parsedAmt.toLocaleString()}`);
      setTimeout(() => {
        setIsVoiceOpen(false);
        setVoiceQuery('');
      }, 2000);
    }, 1200);
  };

  // Trigger high fidelity programmatic PDF export using jsPDF
  const handlePrintPDF = () => {
    const activeBookTxs = transactions.filter(t => t.bookId === activeBookId || (!t.bookId && activeBookId === 'book-1'));
    
    const totalIn = activeBookTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalOut = activeBookTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netBal = totalIn - totalOut;

    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4'
    });

    // Elegant heading
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(20, 24, 33);
    doc.text("Cashbook", 14, 20);

    doc.setFontSize(10);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(110, 120, 140);
    doc.text(`Report Generated On: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 26);

    // Decorative line
    doc.setDrawColor(220, 225, 235);
    doc.setLineWidth(0.5);
    doc.line(14, 30, 196, 30);

    // active Cashbook Meta
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229); // Indigo 600
    doc.text(`CASHBOOK: ${activeBookObj.name.toUpperCase()}`, 14, 38);

    // Stylish Stats box
    doc.setFillColor(245, 247, 252);
    doc.roundedRect(14, 43, 182, 22, 3, 3, "F");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 110, 130);
    doc.text("TOTAL CASH IN", 20, 50);
    doc.text("TOTAL CASH OUT", 80, 50);
    doc.text("NET BALANCE", 145, 50);

    doc.setFontSize(12);
    doc.setTextColor(21, 128, 61); // Green 700 (Legible on light print bg)
    doc.text(`Rs. ${totalIn.toLocaleString()}`, 20, 58);

    doc.setTextColor(185, 28, 28); // Red 700
    doc.text(`Rs. ${totalOut.toLocaleString()}`, 80, 58);

    const netBalColor = netBal >= 0 ? [21, 128, 61] : [185, 28, 28];
    doc.setTextColor(netBalColor[0], netBalColor[1], netBalColor[2]);
    doc.text(`Rs. ${netBal.toLocaleString()}`, 145, 58);

    // Table Header section
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("DETAILED TRANSACTION LEDGER ENTRIES", 14, 75);

    const startY = 81;
    doc.setFillColor(30, 41, 59); // Dark blue gray header
    doc.rect(14, startY, 182, 8, "F");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text("DATE & TIME", 18, startY + 5.5);
    doc.text("CATEGORY", 55, startY + 5.5);
    doc.text("REMARKS / NOTES", 90, startY + 5.5);
    doc.text("TYPE", 155, startY + 5.5);
    doc.text("AMOUNT", 175, startY + 5.5);

    let curY = startY + 8;
    const rowHeight = 7.5;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    activeBookTxs.forEach((tx, idx) => {
      // Check for overflow/pagination
      if (curY > 270) {
        doc.addPage();
        doc.setFillColor(30, 41, 59);
        doc.rect(14, 15, 182, 8, "F");
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("DATE & TIME", 18, 20.5);
        doc.text("CATEGORY", 55, 20.5);
        doc.text("REMARKS / NOTES", 90, 20.5);
        doc.text("TYPE", 155, 20.5);
        doc.text("AMOUNT", 175, 20.5);

        curY = 23;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
      }

      // Zebra striping
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, curY, 182, rowHeight, "F");
      }

      const displayDate = `${tx.date} ${tx.time || ''}`;
      const cleanRemarks = tx.notes || 'No notes listed';
      const cleanCategory = tx.category.toUpperCase();
      const typeLabel = tx.type === 'income' ? 'CASH IN' : 'CASH OUT';
      const amountLabel = `Rs. ${tx.amount.toLocaleString()}`;

      // Draw values
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text(displayDate, 18, curY + 5);
      doc.text(cleanCategory, 55, curY + 5);

      // Crop remarks to look beautiful on column structure
      const truncatedRemarks = cleanRemarks.length > 40 ? cleanRemarks.substring(0, 37) + '...' : cleanRemarks;
      doc.text(truncatedRemarks, 90, curY + 5);

      doc.setFont("Helvetica", "bold");
      if (tx.type === 'income') {
        doc.setTextColor(21, 128, 61); // Green 700
      } else {
        doc.setTextColor(185, 28, 28); // Red 700
      }
      doc.text(typeLabel, 155, curY + 5);
      doc.text(amountLabel, 175, curY + 5);

      curY += rowHeight;
    });

    // Add signature/watermark
    doc.setFont("Helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Cashbook. Count of entries: ${activeBookTxs.length}`, 14, Math.min(curY + 12, 285));

    // Save and trigger immediate silent download
    const filename = `${activeBookObj.name.toLowerCase().replace(/\s+/g, '_')}_ledger.pdf`;
    doc.save(filename);
  };

  const txToConfirmDelete = useMemo(() => {
    return transactions.find(t => t.id === deleteConfirmTxId) || null;
  }, [transactions, deleteConfirmTxId]);

  return (
    <div className="min-h-screen bg-[#13151f] text-slate-100 font-sans antialiased pb-28 transition-colors duration-300 relative overflow-x-hidden">
      
      {/* Dynamic Ambient Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
        <div className="absolute top-[5%] left-[10%] w-[40%] h-[35%] rounded-full bg-blue-900/10 blur-[130px]" />
        <div className="absolute bottom-[10%] right-[10%] w-[35%] h-[35%] rounded-full bg-emerald-950/10 blur-[120px]" />
      </div>

      <div className="max-w-md mx-auto min-h-screen bg-[#13151f] shadow-2xl relative z-10 border-x border-[#232736]/40 flex flex-col justify-between">
        
        {/* UPPER VIEW SPACE */}
        <div className="flex-1">

          {/* GORGEOUS PWA COMPANION BANNER */}
          <AnimatePresence>
            {showPWACompanionBanner && deferredPrompt && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-gradient-to-r from-indigo-950/90 via-cyan-950/80 to-[#0e111d] border-b border-cyan-500/20 px-4 py-3 flex items-center justify-between gap-3 relative z-40 shadow-lg overflow-hidden shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 shrink-0 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.25)]">
                    <Download size={16} className="animate-bounce" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[11px] font-black text-white leading-tight uppercase tracking-wider font-sans">Install Standalone App</h4>
                    <p className="text-[9px] text-cyan-400 font-bold uppercase tracking-widest mt-0.5 truncate">Fast, Offline & One-Click Launch</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={handlePWAInstallTrigger}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-[10px] font-black text-white rounded-full uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    Install
                  </button>
                  <button
                    onClick={() => {
                      setShowPWACompanionBanner(false);
                      sessionStorage.setItem('pwa_dismissed', 'true');
                    }}
                    className="p-1 hover:bg-white/10 text-slate-450 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Dismiss"
                  >
                    <X size={14} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* MAIN TAB CONTROLLER ROUTER */}
          {activeTab === 'cashbooks' && (
            <>
              {/***********************************************************
               * SUB-PREVIEW A : BOOK DETAIL VIEW (Screenshot 1)
               * Visible only when a specific cashbook is drilled down!
               ***********************************************************/}
              {activeBookId ? (
                <div className="animate-fadeIn">
                  
                  {/* APP TITLE HEADER BAR */}
                  <header className="sticky top-0 z-30 bg-[#0d0f18]/80 backdrop-blur-xl border-b border-white/[0.04] px-4 pt-[calc(env(safe-area-inset-top,20px)+14px)] pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 text-left">
                        <button 
                          onClick={() => handleActiveBookSelect(null)}
                          className="w-10 h-10 flex items-center justify-center transition-all bg-transparent hover:opacity-80 cursor-pointer"
                          title="Go back to Home"
                        >
                          <Star size={26} className="text-cyan-400 fill-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.95)] animate-pulse shrink-0" />
                        </button>
                        {isEditingUserName ? (
                          <input
                            type="text"
                            value={editUserNameValue}
                            onChange={(e) => setEditUserNameValue(e.target.value)}
                            onBlur={() => {
                              setIsEditingUserName(false);
                              if (editUserNameValue.trim()) {
                                setUserName(editUserNameValue.trim());
                                localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setIsEditingUserName(false);
                                if (editUserNameValue.trim()) {
                                  setUserName(editUserNameValue.trim());
                                  localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                                }
                              } else if (e.key === 'Escape') {
                                setIsEditingUserName(false);
                              }
                            }}
                            className="bg-[#1e2230] border border-[#3b82f6] text-sm font-black text-white px-2 py-0.5 rounded-lg w-24 font-sans focus:outline-none"
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsEditingUserName(true);
                              setEditUserNameValue(userName);
                            }}
                            className="text-sm font-black text-slate-200 tracking-wide font-sans cursor-pointer hover:text-cyan-300 border-b border-dashed border-slate-500/50 hover:border-cyan-300 transition-colors"
                            title="Click here to change your profile name"
                          >
                            {userName}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-605 font-mono text-xs">/</span>
                      <div className="relative">
                        <button 
                          onClick={() => setShowTitleDropdown(!showTitleDropdown)}
                          className="text-xs font-black text-indigo-400 bg-indigo-950/40 border border-indigo-900/30 hover:border-indigo-500/50 hover:bg-indigo-950/60 px-2.5 py-1 rounded-lg flex items-center gap-2 truncate max-w-[150px] transition-all cursor-pointer" 
                          title="Click for options (Reset entries, Rename book, Erase profile)"
                        >
                          <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
                            <BookOpen size={14} className="text-indigo-400" />
                            <ChevronDown size={10} className="absolute -bottom-1 -right-1 text-indigo-300" />
                          </div>
                          <span className="truncate">{activeBookObj.name}</span>
                        </button>

                        {showTitleDropdown && (
                          <>
                            <div 
                              className="fixed inset-0 z-40 bg-transparent" 
                              onClick={() => setShowTitleDropdown(false)} 
                            />
                            <div className="absolute left-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-48 shadow-2xl py-1.5 z-50 text-xs text-slate-200 animate-fadeIn">
                              <button
                                onClick={() => {
                                  setShowTitleDropdown(false);
                                  setBookToReset(activeBookObj);
                                  setResetConfirmationName('');
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold transition-all"
                              >
                                <RotateCcw size={14} className="text-amber-400" />
                                <div>
                                  <div className="font-semibold text-slate-200">Reset Book entry</div>
                                  <div className="text-[9px] text-slate-500 font-normal">Entries saaf karein</div>
                                </div>
                              </button>
                              
                              <button
                                onClick={() => {
                                  setShowTitleDropdown(false);
                                  setBookToRename(activeBookObj);
                                  setRenameBookValue(activeBookObj.name);
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold transition-all"
                              >
                                <Edit3 size={14} className="text-cyan-400" />
                                <div>
                                  <div className="font-semibold text-slate-200">Edit Profile title</div>
                                  <div className="text-[9px] text-slate-500 font-normal">Naam tabdeel karein</div>
                                </div>
                              </button>

                              <button
                                onClick={() => {
                                  setShowTitleDropdown(false);
                                  setBookToDelete(activeBookObj);
                                  setDeleteConfirmationName('');
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-[#252a3b]/80 hover:text-red-400 flex items-center gap-2.5 font-bold text-red-400/90 transition-all border-t border-[#2d3247]/50 mt-1"
                              >
                                <Trash2 size={14} className="text-red-500 animate-pulse" />
                                <div>
                                  <div className="font-semibold text-red-400">Erase profile</div>
                                  <div className="text-[9px] text-red-500/60 font-normal">Profile mitaayein</div>
                                </div>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-350 relative">
                      <button 
                        onClick={handlePrintPDF}
                        className="p-1.5 hover:bg-white/[0.05] rounded-xl transition-all cursor-pointer text-cyan-400 hover:text-cyan-300"
                        title="Export PDF Report"
                      >
                        <FileSpreadsheet size={17} />
                      </button>
                      <button 
                        onClick={() => handleActiveBookSelect(null)}
                        className="p-1.5 hover:bg-white/[0.05] rounded-xl transition-all text-slate-400 hover:text-white"
                        title="Go back to Home"
                      >
                        <Home size={15} />
                      </button>

                      <button 
                        onClick={() => setShowMainMenuDropdown(!showMainMenuDropdown)}
                        className="p-1.5 hover:bg-[#252a3b] rounded-lg text-slate-300 transition-colors"
                        title="Main Menu"
                      >
                        <MoreVertical size={17} />
                      </button>

                      {showMainMenuDropdown && (
                        <>
                          <div 
                            className="fixed inset-0 z-40 bg-transparent" 
                            onClick={() => setShowMainMenuDropdown(false)} 
                          />
                          <div className="absolute right-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-44 shadow-2xl py-1.5 z-50 text-xs text-slate-200">
                            <button
                              onClick={() => {
                                setIsNewBookModalOpen(true);
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-blue-400 border-b border-white/[0.04] mb-1 pb-2 cursor-pointer"
                            >
                              <Plus size={14} className="text-blue-400 font-extrabold" />
                              <span>Create cash book</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveTab('cashbooks');
                                setActiveBookId(null);
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold"
                            >
                              <BookOpen size={14} />
                              <span>Cashbooks</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveTab('settings');
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold"
                            >
                              <Settings size={14} />
                              <span>Settings</span>
                            </button>
                            <button
                              onClick={() => {
                                handlePWAInstallTrigger();
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-cyan-400 border-t border-white/[0.04] mt-1 pt-2"
                            >
                              <Download size={14} />
                              <span>Install App</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </header>

                  <div className="p-4 space-y-4">
                    {/* TOP 3 UNIFORM ACTION BUTTONS (Report / Search / Filters) */}
                    <div className="grid grid-cols-3 gap-1 sm:gap-2 my-0.5 relative z-20">
                      {/* REPORT BUTTON (Leftmost) */}
                      <button
                        onClick={() => setShowReportOverlay(true)}
                        className="py-2.5 px-0.5 rounded-xl bg-[#1e1e30]/80 hover:bg-[#2a2a44] border border-indigo-500/40 hover:border-indigo-400/80 backdrop-blur-xl text-indigo-300 font-extrabold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1 shadow-[0_4px_15px_rgba(79,70,229,0.15)] active:scale-95 transition-all cursor-pointer select-none"
                      >
                        <PieChart size={15} className="text-indigo-400 shrink-0" />
                        <span className="tracking-wider uppercase text-[10px]">REPORT</span>
                      </button>

                      {/* SEARCH BUTTON */}
                      <button
                        onClick={() => setShowBookTxSearch(!showBookTxSearch)}
                        className={`py-2.5 px-0.5 rounded-xl bg-[#131d33]/60 hover:bg-[#1a2744]/80 border ${showBookTxSearch ? 'border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]' : 'border-cyan-500/30 hover:border-cyan-400/60'} backdrop-blur-xl text-cyan-300 font-extrabold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1 shadow-[0_4px_15px_rgba(0,0,0,0.25)] active:scale-95 transition-all cursor-pointer select-none`}
                      >
                        <Search size={15} className="text-cyan-400 shrink-0" />
                        <span className="tracking-wider uppercase text-[10px]">SEARCH</span>
                      </button>

                      {/* FILTERS DROPDOWN BUTTON (Rightmost) */}
                      <button
                        onClick={() => setShowFilterDropdownMenu(!showFilterDropdownMenu)}
                        className={`py-2.5 px-0.5 rounded-xl bg-[#1e2230]/80 hover:bg-slate-800 border ${
                          selectedDateFilter !== 'All Time' || selectedTypeFilter !== 'All' || selectedCategoryFilter !== 'All' || selectedPaymentFilter !== 'All'
                            ? 'border-blue-400 text-blue-300 shadow-[0_0_12px_rgba(59,130,246,0.3)]'
                            : 'border-slate-700 text-slate-300'
                        } backdrop-blur-xl font-extrabold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1 shadow-md active:scale-95 transition-all cursor-pointer select-none relative`}
                      >
                        <Sliders size={14} className="text-blue-400 shrink-0" />
                        <div className="flex items-center gap-0.5">
                          <span className="tracking-wider uppercase text-[10px]">FILTERS</span>
                          <ChevronDown size={11} className={`transition-transform duration-200 ${showFilterDropdownMenu ? 'rotate-180' : ''}`} />
                        </div>
                        {(selectedDateFilter !== 'All Time' || selectedTypeFilter !== 'All' || selectedCategoryFilter !== 'All' || selectedPaymentFilter !== 'All') && (
                          <span className="absolute 1 sm:-top-1 1 sm:-right-1 w-2.5 h-2.5 bg-blue-500 rounded-full ring-2 ring-[#1e2230]" />
                        )}
                      </button>

                      {/* FLOATING DROPDOWN MENU FOR FILTERS */}
                      <AnimatePresence>
                        {showFilterDropdownMenu && (
                          <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="absolute right-0 top-14 z-50 bg-[#1e2230] border border-[#3b82f6]/50 rounded-2xl shadow-2xl p-2.5 w-64 space-y-1.5 text-slate-200 text-xs backdrop-blur-2xl"
                          >
                            <div className="flex items-center justify-between pb-1.5 border-b border-slate-700/60 px-1 text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider">
                              <span>Quick Filters</span>
                              {(selectedDateFilter !== 'All Time' || selectedTypeFilter !== 'All' || selectedCategoryFilter !== 'All' || selectedPaymentFilter !== 'All') && (
                                <button
                                  onClick={() => {
                                    setSelectedDateFilter('All Time');
                                    setSelectedTypeFilter('All');
                                    setSelectedCategoryFilter('All');
                                    setSelectedPaymentFilter('All');
                                    setShowFilterDropdownMenu(false);
                                  }}
                                  className="text-[10px] text-red-400 hover:text-red-300 underline cursor-pointer normal-case font-sans font-bold"
                                >
                                  Reset All
                                </button>
                              )}
                            </div>

                            <button
                              onClick={() => {
                                setIsFilterDrawerOpen(true);
                                setShowFilterDropdownMenu(false);
                              }}
                              className="w-full px-2.5 py-2 bg-slate-800/80 hover:bg-blue-600/20 rounded-xl flex items-center justify-between transition-colors font-bold text-blue-400 text-left border border-blue-500/30"
                            >
                              <div className="flex items-center gap-2">
                                <Sliders size={13} />
                                <span>All Filters & Sorting</span>
                              </div>
                              <ChevronRight size={13} />
                            </button>

                            <button
                              onClick={() => {
                                setActiveFilterCategory('Date');
                                setIsFilterDrawerOpen(true);
                                setShowFilterDropdownMenu(false);
                              }}
                              className="w-full px-2.5 py-2 hover:bg-slate-800 rounded-xl flex items-center justify-between transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 text-slate-300 font-medium">
                                <Calendar size={13} className="text-indigo-400" />
                                <span>Select Date</span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md truncate max-w-[100px]">
                                {selectedDateFilter}
                              </span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveFilterCategory('Entry Type');
                                setIsFilterDrawerOpen(true);
                                setShowFilterDropdownMenu(false);
                              }}
                              className="w-full px-2.5 py-2 hover:bg-slate-800 rounded-xl flex items-center justify-between transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 text-slate-300 font-medium">
                                <span className="w-3.5 h-3.5 flex items-center justify-center font-bold text-emerald-400 text-[10px] bg-emerald-500/10 rounded">±</span>
                                <span>Entry Type</span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md truncate max-w-[100px]">
                                {selectedTypeFilter}
                              </span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveFilterCategory('Category');
                                setIsFilterDrawerOpen(true);
                                setShowFilterDropdownMenu(false);
                              }}
                              className="w-full px-2.5 py-2 hover:bg-slate-800 rounded-xl flex items-center justify-between transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 text-slate-300 font-medium">
                                <Layers size={13} className="text-amber-400" />
                                <span>Category</span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md truncate max-w-[100px]">
                                {selectedCategoryFilter}
                              </span>
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* SEARCH REMARK BOX (visible when Toggled or filtering) */}
                    {(showBookTxSearch || customSearchQuery) && (
                      <div className="relative animate-fadeIn">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400" />
                        <input 
                          type="text" 
                          value={customSearchQuery}
                          onChange={(e) => setCustomSearchQuery(e.target.value)}
                          placeholder="Search by remark or amount"
                          className="w-full bg-[#1e2230] text-slate-100 border border-[#3b82f6]/50 pl-9 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:border-cyan-400 placeholder-slate-500 shadow-md"
                          autoFocus
                        />
                        {customSearchQuery && (
                          <button 
                            onClick={() => setCustomSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-[10px] font-bold cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}

                    {/* CORE LEDGER NET BALANCE COMPACT 1-LINE SUM CARD */}
                    <div className="bg-[#141829] border border-[#2d3554] rounded-2xl p-3 sm:p-3.5 shadow-xl relative overflow-hidden">
                      <div className="grid grid-cols-3 gap-1 sm:gap-2 text-center divide-x divide-[#262f4d]">
                        {/* Total In */}
                        <div className="px-1 sm:px-2 flex flex-col justify-center min-w-0">
                          <div className="text-[10px] sm:text-xs text-slate-400 font-bold truncate uppercase tracking-wider">Total In (+)</div>
                          <div className="text-xs sm:text-sm font-black font-mono text-[#1fb887] tracking-tight truncate mt-0.5" title={`₨ ${activeBookStats.totalIncome.toLocaleString()}`}>
                            ₨ {activeBookStats.totalIncome.toLocaleString()}
                          </div>
                        </div>

                        {/* Total Out */}
                        <div className="px-1 sm:px-2 flex flex-col justify-center min-w-0">
                          <div className="text-[10px] sm:text-xs text-slate-400 font-bold truncate uppercase tracking-wider">Total Out (-)</div>
                          <div className="text-xs sm:text-sm font-black font-mono text-[#ea5d5d] tracking-tight truncate mt-0.5" title={`₨ ${activeBookStats.totalExpenses.toLocaleString()}`}>
                            ₨ {activeBookStats.totalExpenses.toLocaleString()}
                          </div>
                        </div>

                        {/* Net Balance (Blue) */}
                        <div className="px-1 sm:px-2 flex flex-col justify-center min-w-0">
                          <div className="text-[10px] sm:text-xs text-slate-400 font-bold truncate uppercase tracking-wider">Net Balance</div>
                          <div className="text-xs sm:text-sm font-black font-mono text-[#3b82f6] tracking-tight truncate mt-0.5" title={`₨ ${activeBookStats.balance.toLocaleString()}`}>
                            ₨ {activeBookStats.balance.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* TIMELINE OF GROUPS & ENTRIES */}
                    <div className="space-y-4">
                      
                      {groupedTimeline.length === 0 ? (
                        <div className="text-center py-10 text-xs font-bold font-mono tracking-widest text-[#555a73] uppercase">
                          Empty
                        </div>
                      ) : (
                        groupedTimeline.map((group) => (
                          <div key={group.date} className="space-y-2">
                            {/* Group Date Header */}
                            <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500 font-mono mt-3 mb-1 border-b border-[#282b3d] pb-1 flex justify-between items-center">
                              <span>
                                {new Date(group.date).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}
                              </span>
                              <span>
                                {group.entries.length} {group.entries.length === 1 ? 'Entry' : 'Entries'}
                              </span>
                            </div>

                            {/* Entries List items */}
                            <div className="space-y-2.5">
                              {group.entries.map((tx) => {
                                const catColor = DEFAULT_CATEGORIES.find(c => c.name === tx.category)?.color || '#3b82f6';
                                const runBal = runningBalancesMap[tx.id];

                                return (
                                  <div 
                                    key={tx.id}
                                    className="bg-[#1e2230] border border-[#282b3d] rounded-xl py-2 px-3 flex flex-col hover:border-slate-650 transition-all gap-1 group"
                                  >
                                    <div className="flex justify-between items-center gap-3 w-full">
                                      <div 
                                        onClick={() => setExpandedTxId(expandedTxId === tx.id ? null : tx.id)}
                                        className="flex-1 min-w-0 py-0.5 cursor-pointer select-none group/title"
                                        title="Click to edit or delete"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          <div 
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{ backgroundColor: catColor }}
                                          />
                                          <h5 className="text-xs font-bold text-white truncate group-hover/title:text-cyan-300 transition-colors flex items-center gap-1">
                                            {tx.notes || 'No description added'}
                                          </h5>
                                        </div>

                                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                          <span className="text-[9px] bg-slate-800 text-slate-400 font-bold px-1.5 py-0.5 rounded uppercase font-mono">
                                            {tx.category}
                                          </span>
                                          {tx.paymentMode && (
                                            <span className="text-[9px] bg-blue-900/20 text-blue-400 font-bold px-1.5 py-0.5 rounded">
                                              {tx.paymentMode}
                                            </span>
                                          )}
                                          <span className="text-[9px] text-slate-500 font-medium font-mono">
                                            {tx.time || 'at 12:00 pm'}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0 flex flex-col items-end justify-center py-0.5">
                                        <div className="flex items-center gap-2 justify-end">
                                          <div className={`text-sm font-extrabold font-mono leading-none ${tx.type === 'income' ? 'text-[#1fb887]' : 'text-[#ea5d5d]'}`}>
                                            {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()}
                                          </div>
                                        </div>
                                        
                                        <div className="flex items-center justify-end gap-2 mt-1">
                                          <span className="text-[9px] text-slate-500 font-mono tracking-tight leading-none">
                                            Balance: {runBal >= 0 ? '' : '-'}{Math.abs(runBal).toLocaleString()}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* INLINE ACTION MENU EMBEDDED INSIDE TX ON TITLE CLICK */}
                                    <AnimatePresence>
                                      {expandedTxId === tx.id && (
                                        <motion.div
                                          initial={{ opacity: 0, height: 0 }}
                                          animate={{ opacity: 1, height: 'auto' }}
                                          exit={{ opacity: 0, height: 0 }}
                                          className="w-full mt-1.5 pt-2 border-t border-slate-700/60 overflow-hidden"
                                        >
                                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-[#141829] p-2 rounded-lg border border-indigo-500/30 text-xs">
                                            <span className="text-[10px] font-mono text-slate-400 truncate max-w-full sm:max-w-[240px]">
                                              Selected: <strong className="text-white">{tx.notes || 'Entry'}</strong>
                                            </span>
                                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                              <button
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setEditingTransaction(tx);
                                                  setIsModalOpen(true);
                                                  setExpandedTxId(null);
                                                }}
                                                className="flex-1 sm:flex-initial px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 rounded-md font-bold flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 shadow-sm"
                                              >
                                                <Edit3 size={12} />
                                                <span>Edit</span>
                                              </button>
                                              <button
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleDeleteTransaction(tx.id);
                                                  setExpandedTxId(null);
                                                }}
                                                className="flex-1 sm:flex-initial px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 border border-red-400/40 text-red-400 rounded-md font-bold flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 shadow-sm"
                                              >
                                                <Trash2 size={12} />
                                                <span>Delete</span>
                                              </button>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                );
                              })}
                            </div>

                          </div>
                        ))
                      )}

                    </div>

                  </div>

                  {/* BOTTOM FLOATING ACTIONS SYSTEM FOR ACTIVE CASHBOOK */}
                  <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-md bg-transparent px-6 z-40 flex justify-end items-center pointer-events-none">
                    
                    {/* Bottom Right: Add Transaction Button with transparent background and custom rainbow-colored X-shaped star icon */}
                    <button 
                      onClick={() => {
                        setEditingTransaction(null);
                        setModalForcedType(null);
                        setIsModalOpen(true);
                      }}
                      className="w-14 h-14 rounded-full bg-transparent flex items-center justify-center active:scale-90 transition-all duration-300 pointer-events-auto relative group cursor-pointer"
                      title="Add Cash Entry"
                    >
                      <svg 
                        viewBox="0 0 24 24" 
                        className="w-12 h-12 rotate-45 group-hover:scale-115 transition-transform duration-300"
                      >
                        {/* Top Wing - Red/Pink */}
                        <path 
                          d="M 12 12 L 9 9 L 12 1.5 L 15 9 Z" 
                          fill="#FF3366" 
                          className="drop-shadow-[0_0_6px_rgba(255,51,102,0.85)]"
                        />
                        {/* Right Wing - Amber/Yellow */}
                        <path 
                          d="M 12 12 L 15 9 L 22.5 12 L 15 15 Z" 
                          fill="#FFC107" 
                          className="drop-shadow-[0_0_6px_rgba(255,193,7,0.85)]"
                        />
                        {/* Bottom Wing - Emerald/Green */}
                        <path 
                          d="M 12 12 L 15 15 L 12 22.5 L 9 15 Z" 
                          fill="#1fb887" 
                          className="drop-shadow-[0_0_6px_rgba(31,184,135,0.85)]"
                        />
                        {/* Left Wing - Cyan/Blue */}
                        <path 
                          d="M 12 12 L 9 15 L 1.5 12 L 9 9 Z" 
                          fill="#00B0FF" 
                          className="drop-shadow-[0_0_6px_rgba(0,176,255,0.85)]"
                        />
                      </svg>
                    </button>

                  </div>

                </div>
              ) : (
                /***********************************************************
                 * SUB-PREVIEW B : BOOKS DIRECTORY HOME (Screenshot 2)
                 * Visible when no active cashbook is currently focused.
                 ***********************************************************/
                <div className="animate-fadeIn">
                      {/* APP BRAND BAR */}
                  <header className="sticky top-0 z-30 bg-[#0d0f18]/80 backdrop-blur-xl border-b border-white/[0.04] px-4 pt-[calc(env(safe-area-inset-top,20px)+14px)] pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 hover:opacity-90 transition-all text-left">
                      <div className="w-10 h-10 flex items-center justify-center transition-all bg-transparent">
                        <Star size={26} className="text-cyan-400 fill-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.95)] animate-pulse shrink-0" />
                      </div>
                      
                      {isEditingUserName ? (
                        <input
                          type="text"
                          value={editUserNameValue}
                          onChange={(e) => setEditUserNameValue(e.target.value)}
                          onBlur={() => {
                            setIsEditingUserName(false);
                            if (editUserNameValue.trim()) {
                              setUserName(editUserNameValue.trim());
                              localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setIsEditingUserName(false);
                              if (editUserNameValue.trim()) {
                                setUserName(editUserNameValue.trim());
                                localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                              }
                            } else if (e.key === 'Escape') {
                              setIsEditingUserName(false);
                            }
                          }}
                          className="bg-[#1e2230] border border-[#3b82f6] text-sm font-black text-white px-2 py-0.5 rounded-lg w-28 font-sans focus:outline-none"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsEditingUserName(true);
                            setEditUserNameValue(userName);
                          }}
                          className="text-sm font-black text-slate-200 tracking-wide font-sans cursor-pointer hover:text-cyan-300 border-b border-dashed border-slate-500/50 hover:border-cyan-300 transition-colors"
                          title="Click here to change your profile name"
                        >
                          {userName}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 relative">
                      <button 
                        onClick={() => setShowBookSearch(!showBookSearch)}
                        className={`p-2 hover:bg-white/[0.05] rounded-xl transition-all cursor-pointer ${showBookSearch ? 'text-cyan-400 bg-white/[0.03]' : 'text-slate-400'}`}
                        title="Search cashbooks"
                      >
                        <Search size={18} />
                      </button>

                      <button 
                        onClick={() => setShowMainMenuDropdown(!showMainMenuDropdown)}
                        className="p-1.5 hover:bg-[#252a3b] rounded-lg text-slate-300 transition-colors relative"
                        title="Main Menu"
                      >
                        <MoreVertical size={20} />
                      </button>

                      {showMainMenuDropdown && (
                        <>
                          <div 
                            className="fixed inset-0 z-40 bg-transparent" 
                            onClick={() => setShowMainMenuDropdown(false)} 
                          />
                          <div className="absolute right-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-44 shadow-2xl py-1.5 z-50 text-xs text-slate-200">
                            <button
                              onClick={() => {
                                setIsNewBookModalOpen(true);
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-blue-400 border-b border-white/[0.04] mb-1 pb-2 cursor-pointer"
                            >
                              <Plus size={14} className="text-blue-400 font-extrabold" />
                              <span>Create cash book</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveTab('cashbooks');
                                setActiveBookId(null);
                                setShowMainMenuDropdown(false);
                              }}
                              className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'cashbooks' && !activeBookId ? 'text-indigo-400' : ''}`}
                            >
                              <BookOpen size={14} />
                              <span>Cashbooks</span>
                            </button>
                            <button
                              onClick={() => {
                                  setActiveTab('settings');
                                  setShowMainMenuDropdown(false);
                                }}
                              className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'settings' ? 'text-indigo-400' : ''}`}
                            >
                              <Settings size={14} />
                              <span>Settings</span>
                            </button>
                            <button
                              onClick={() => {
                                handlePWAInstallTrigger();
                                setShowMainMenuDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-cyan-400 border-t border-white/[0.04] mt-1 pt-2 cursor-pointer"
                            >
                              <Download size={14} />
                              <span>Install App</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </header>

                  {/* Inline Book Search Sliding Input Panel */}
                  <AnimatePresence>
                    {showBookSearch && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-4 py-2 border-b border-white/[0.04] bg-[#0d0f18]/60 backdrop-blur-md flex items-center gap-2"
                      >
                        <Search size={13} className="text-slate-500" />
                        <input 
                          type="text"
                          value={bookSearchQuery}
                          onChange={(e) => setBookSearchQuery(e.target.value)}
                          placeholder="Search cashbooks by name..."
                          className="bg-transparent border-none text-xs text-white focus:outline-none w-full placeholder-slate-600 font-sans"
                          autoFocus
                        />
                        {bookSearchQuery && (
                          <button 
                            onClick={() => setBookSearchQuery('')} 
                            className="text-[10px] text-slate-500 hover:text-slate-350"
                          >
                            Clear
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Reorder Mode Indicator */}
                  {isReorderMode && (
                    <div className="flex items-center justify-between text-[11px] py-1.5 px-4 bg-blue-950/30 border-b border-blue-500/20 text-blue-300 font-bold tracking-wide backdrop-blur-sm animate-fadeIn">
                      <span className="flex items-center gap-1.5 font-bold">
                        <span className="inline-block w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0" />
                        ترتیب تبدیل کریں (Reorder Mode is Active)
                      </span>
                      <button 
                        onClick={() => setIsReorderMode(false)}
                        className="text-[10px] font-black text-white bg-blue-600 hover:bg-blue-500 px-2.5 py-1 rounded-lg shadow-md transition-all cursor-pointer leading-none"
                      >
                        DONE
                      </button>
                    </div>
                  )}

                  <div className="p-4 space-y-4">

                    {/* BOOK ITEMS DIRECTORY LIST */}
                    <div className="space-y-3">
                      {filteredAndSortedBooks.map((book) => {
                        const bal = getBookBalance(book.id);
                        const bookIndex = books.findIndex(b => b.id === book.id);
                        const isDraggingNow = activeLongPressId === book.id;
                        
                        return (
                          <div 
                            key={book.id}
                            onClick={() => {
                              if (!isReorderMode) {
                                handleActiveBookSelect(book.id);
                              }
                            }}
                            onMouseDown={() => startLongPress(book.id)}
                            onMouseUp={endLongPress}
                            onMouseLeave={endLongPress}
                            onTouchStart={() => startLongPress(book.id)}
                            onTouchEnd={endLongPress}
                            className={`bg-gradient-to-r from-white/[0.04] to-white/[0.015] backdrop-blur-md border ${
                              isReorderMode 
                                ? 'border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.15)] animate-pulse' 
                                : isDraggingNow
                                  ? 'border-yellow-500/40 scale-95 transition-all'
                                  : 'border-white/[0.06] hover:border-cyan-500/30'
                            } p-4 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-250 select-none hover:bg-white/[0.06] hover:shadow-[0_0_20px_rgba(6,182,212,0.12)] active:scale-[0.99] group`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              {/* Book Numbering Index Container */}
                              <div className="w-10 h-10 bg-cyan-950/20 border border-cyan-500/30 rounded-xl flex items-center justify-center text-cyan-400 font-mono font-bold text-sm shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-transform group-hover:scale-105 shrink-0">
                                {bookIndex + 1}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-sm font-extrabold text-white tracking-wide truncate">{book.name}</h3>
                                <p className="text-[9px] text-[#848fa8] mt-1 uppercase font-mono tracking-wider font-bold">
                                  {isReorderMode ? 'Use Arrows to move' : 'Updated Just Now'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                <div className={`text-base font-extrabold font-mono tracking-tight ${bal >= 0 ? 'text-[#1fb887]' : 'text-[#ea5d5d]'}`}>
                                  {bal >= 0 ? '+' : ''}{bal.toLocaleString()} <span className="text-[11px] font-sans font-bold">Rs</span>
                                </div>
                                <span className="text-[9px] text-[#555a73] uppercase tracking-wider font-bold block mt-0.5">Net Balance</span>
                              </div>

                              {isReorderMode ? (
                                <div className="flex flex-col gap-1 bg-blue-950/40 p-1.5 rounded-lg border border-blue-500/20">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      shiftBookById(book.id, 'up');
                                    }}
                                    disabled={bookIndex === 0}
                                    className="p-1 text-blue-400 hover:text-white disabled:text-slate-600 disabled:opacity-30 self-center transition-colors cursor-pointer"
                                    title="Move Up"
                                  >
                                    <ChevronUp size={16} />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      shiftBookById(book.id, 'down');
                                    }}
                                    disabled={bookIndex === books.length - 1}
                                    className="p-1 text-blue-400 hover:text-white disabled:text-slate-600 disabled:opacity-30 self-center transition-colors cursor-pointer"
                                    title="Move Down"
                                  >
                                    <ChevronDown size={16} />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setBookToRename(book);
                                      setRenameBookValue(book.name);
                                    }}
                                    className="p-1.5 hover:bg-white/[0.05] text-slate-500 hover:text-amber-400 rounded-lg transition-all"
                                    title="Rename Ledger Book"
                                  >
                                    <Pen size={12} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {filteredAndSortedBooks.length === 0 && (
                        <div className="text-center py-10 bg-white/[0.01] rounded-2xl border border-white/[0.03] px-4">
                          <p className="text-xs text-slate-500 font-mono">No cashbooks match your query.</p>
                          <button 
                            onClick={() => { setBookSearchQuery(''); setShowBookSearch(false); }}
                            className="mt-3 text-xs font-bold text-indigo-400 hover:underline"
                          >
                            Reset filters
                          </button>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* BOTTOM FLOATING ACTIONS SYSTEM FOR DIRECTORY HOME */}
                  <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-md bg-transparent px-6 z-40 flex justify-between items-center pointer-events-none">
                    
                    {/* Bottom Left: Reorder Icon Button */}
                    <button 
                      onClick={() => setIsReorderMode(!isReorderMode)}
                      className={`w-14 h-14 rounded-full flex items-center justify-center active:scale-90 transition-all duration-300 pointer-events-auto cursor-pointer shadow-lg border ${
                        isReorderMode 
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.4)]' 
                          : 'bg-[#13151f]/90 text-slate-300 border-white/[0.08] hover:bg-[#252a3b] hover:text-white shadow-[0_4px_20px_rgba(0,0,0,0.5)]'
                      }`}
                      title="Reorder Cashbooks"
                    >
                      <ArrowUpDown size={20} className={isReorderMode ? 'animate-bounce text-blue-400' : 'text-slate-300'} />
                    </button>
                    
                    {/* Bottom Right: Add Cashbook Button with transparent background and custom rainbow-colored X-shaped star icon */}
                    <button 
                      onClick={() => setIsNewBookModalOpen(true)}
                      className="w-14 h-14 rounded-full bg-transparent flex items-center justify-center active:scale-90 transition-all duration-300 pointer-events-auto relative group cursor-pointer"
                      title="Create Cashbook"
                    >
                      <svg 
                        viewBox="0 0 24 24" 
                        className="w-12 h-12 rotate-45 group-hover:scale-115 transition-transform duration-300"
                      >
                        {/* Top Wing - Red/Pink */}
                        <path 
                          d="M 12 12 L 9 9 L 12 1.5 L 15 9 Z" 
                          fill="#FF3366" 
                          className="drop-shadow-[0_0_6px_rgba(255,51,102,0.85)]"
                        />
                        {/* Right Wing - Amber/Yellow */}
                        <path 
                          d="M 12 12 L 15 9 L 22.5 12 L 15 15 Z" 
                          fill="#FFC107" 
                          className="drop-shadow-[0_0_6px_rgba(255,193,7,0.85)]"
                        />
                        {/* Bottom Wing - Emerald/Green */}
                        <path 
                          d="M 12 12 L 15 15 L 12 22.5 L 9 15 Z" 
                          fill="#1fb887" 
                          className="drop-shadow-[0_0_6px_rgba(31,184,135,0.85)]"
                        />
                        {/* Left Wing - Cyan/Blue */}
                        <path 
                          d="M 12 12 L 9 15 L 1.5 12 L 9 9 Z" 
                          fill="#00B0FF" 
                          className="drop-shadow-[0_0_6px_rgba(0,176,255,0.85)]"
                        />
                      </svg>
                    </button>

                  </div>

                </div>
              )}
            </>
          )}

          {/***********************************************************
           * VIEW 2 : HELP CENTER (Tab 2)
           ***********************************************************/}
          {activeTab === 'help' && (
            <div className="animate-fadeIn">
              <header className="sticky top-0 z-30 bg-[#0d0f18]/80 backdrop-blur-xl border-b border-white/[0.04] px-4 pt-[calc(env(safe-area-inset-top,20px)+14px)] pb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 text-left">
                    <button 
                      onClick={() => {
                        setActiveBookId(null);
                        setActiveTab('cashbooks');
                      }}
                      className="w-10 h-10 flex items-center justify-center transition-all bg-transparent hover:opacity-80 cursor-pointer p-0 border-0"
                      title="Go back to Home"
                    >
                      <Star size={26} className="text-cyan-400 fill-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.95)] animate-pulse shrink-0" />
                    </button>
                    {isEditingUserName ? (
                      <input
                        type="text"
                        value={editUserNameValue}
                        onChange={(e) => setEditUserNameValue(e.target.value)}
                        onBlur={() => {
                          setIsEditingUserName(false);
                          if (editUserNameValue.trim()) {
                            setUserName(editUserNameValue.trim());
                            localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setIsEditingUserName(false);
                            if (editUserNameValue.trim()) {
                              setUserName(editUserNameValue.trim());
                              localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                            }
                          } else if (e.key === 'Escape') {
                            setIsEditingUserName(false);
                          }
                        }}
                        className="bg-[#1e2230] border border-[#3b82f6] text-sm font-black text-white px-2 py-0.5 rounded-lg w-24 font-sans focus:outline-none"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span 
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditingUserName(true);
                          setEditUserNameValue(userName);
                        }}
                        className="text-sm font-black text-slate-200 tracking-wide font-sans cursor-pointer hover:text-cyan-300 border-b border-dashed border-slate-500/50 hover:border-cyan-300 transition-colors"
                        title="Click here to change your profile name"
                      >
                        {userName}
                      </span>
                    )}
                  </div>
                  <span className="text-slate-605 font-mono text-xs">/</span>
                  <span className="text-xs font-black text-[#3b82f6] bg-[#3b82f6]/10 border border-[#3b82f6]/20 px-2 py-0.5 rounded-lg" title="Help">
                    Help
                  </span>
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setShowMainMenuDropdown(!showMainMenuDropdown)}
                    className="p-1.5 hover:bg-[#252a3b] rounded-lg text-slate-300 transition-colors"
                    title="Main Menu"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {showMainMenuDropdown && (
                    <>
                      <div 
                        className="fixed inset-0 z-40 bg-transparent" 
                        onClick={() => setShowMainMenuDropdown(false)} 
                      />
                      <div className="absolute right-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-44 shadow-2xl py-1.5 z-50 text-xs text-slate-200">
                        <button
                          onClick={() => {
                            setIsNewBookModalOpen(true);
                            setShowMainMenuDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-blue-400 border-b border-white/[0.04] mb-1 pb-2 cursor-pointer"
                        >
                          <Plus size={14} className="text-blue-400 font-extrabold" />
                          <span>Create cash book</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('cashbooks');
                            setActiveBookId(null);
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'cashbooks' && !activeBookId ? 'text-indigo-400' : ''}`}
                        >
                          <BookOpen size={14} />
                          <span>Cashbooks</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('settings');
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'settings' ? 'text-indigo-400' : ''}`}
                        >
                          <Settings size={14} />
                          <span>Settings</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </header>

              <div className="p-4 space-y-6">

              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <div className="bg-[#1e2230] border border-[#282b3d] p-4 rounded-2xl space-y-2">
                  <h3 className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1">
                    <Info size={13} className="text-indigo-400" />
                    <span>How does Credit/Debit calculations handle?</span>
                  </h3>
                  <p>
                    <strong>Cash In (+)</strong> constitutes incoming advances, payments received, or deposit. It adds up to the net balance of the notebook.
                  </p>
                  <p>
                    <strong>Cash Out (-)</strong> represents daily wages paid, transport booking fees, cement loads, steel bricks procurement. It subtracts from the net book balance.
                  </p>
                </div>

                <div className="bg-[#1fb887]/10 border border-[#1fb887]/20 p-4 rounded-2xl">
                  <h4 className="font-bold text-[#1fb887] text-[11px] uppercase tracking-wider mb-1">
                    Exporting Reports
                  </h4>
                  <p className="text-slate-400 text-xs leading-normal">
                    Click the PDF document symbol inside any ledger screen to compile a beautiful, structured cash report printable representation.
                  </p>
                </div>
              </div>
            </div>
          </div>
          )}

          {/***********************************************************
           * VIEW 3 : SETTINGS SYSTEM (Tab 3 - Screenshot 4 Payment settings)
           ***********************************************************/}
          {activeTab === 'settings' && (
            <div className="animate-fadeIn">
              <header className="sticky top-0 z-30 bg-[#0d0f18]/80 backdrop-blur-xl border-b border-white/[0.04] px-4 pt-[calc(env(safe-area-inset-top,20px)+14px)] pb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 text-left">
                    <button 
                      onClick={() => {
                        setActiveBookId(null);
                        setActiveTab('cashbooks');
                      }}
                      className="w-10 h-10 flex items-center justify-center transition-all bg-transparent hover:opacity-80 cursor-pointer p-0 border-0"
                      title="Go back to Home"
                    >
                      <Star size={26} className="text-cyan-400 fill-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.95)] animate-pulse shrink-0" />
                    </button>
                    {isEditingUserName ? (
                      <input
                        type="text"
                        value={editUserNameValue}
                        onChange={(e) => setEditUserNameValue(e.target.value)}
                        onBlur={() => {
                          setIsEditingUserName(false);
                          if (editUserNameValue.trim()) {
                            setUserName(editUserNameValue.trim());
                            localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setIsEditingUserName(false);
                            if (editUserNameValue.trim()) {
                              setUserName(editUserNameValue.trim());
                              localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                            }
                          } else if (e.key === 'Escape') {
                            setIsEditingUserName(false);
                          }
                        }}
                        className="bg-[#1e2230] border border-[#3b82f6] text-sm font-black text-white px-2 py-0.5 rounded-lg w-24 font-sans focus:outline-none"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span 
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditingUserName(true);
                          setEditUserNameValue(userName);
                        }}
                        className="text-sm font-black text-slate-200 tracking-wide font-sans cursor-pointer hover:text-cyan-300 border-b border-dashed border-slate-500/50 hover:border-cyan-300 transition-colors"
                        title="Click here to change your profile name"
                      >
                        {userName}
                      </span>
                    )}
                  </div>
                  <span className="text-slate-605 font-mono text-xs">/</span>
                  <span className="text-xs font-black text-slate-300 bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 rounded-lg" title="Settings">
                    Settings
                  </span>
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setShowMainMenuDropdown(!showMainMenuDropdown)}
                    className="p-1.5 hover:bg-[#252a3b] rounded-lg text-slate-300 transition-colors"
                    title="Main Menu"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {showMainMenuDropdown && (
                    <>
                      <div 
                        className="fixed inset-0 z-40 bg-transparent" 
                        onClick={() => setShowMainMenuDropdown(false)} 
                      />
                      <div className="absolute right-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-44 shadow-2xl py-1.5 z-50 text-xs text-slate-200">
                        <button
                          onClick={() => {
                            setIsNewBookModalOpen(true);
                            setShowMainMenuDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-blue-400 border-b border-white/[0.04] mb-1 pb-2 cursor-pointer"
                        >
                          <Plus size={14} className="text-blue-400 font-extrabold" />
                          <span>Create cash book</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('cashbooks');
                            setActiveBookId(null);
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'cashbooks' && !activeBookId ? 'text-indigo-400' : ''}`}
                        >
                          <BookOpen size={14} />
                          <span>Cashbooks</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('settings');
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'settings' ? 'text-indigo-400' : ''}`}
                        >
                          <Settings size={14} />
                          <span>Settings</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </header>

              <div className="p-4 space-y-5">

              <div className="space-y-4">
                
                {/* PAYMENT MODE SETTINGS CORE SECTION (Screenshot 4) */}
                <div className="bg-[#1e2230] border border-[#282b3d] p-4 rounded-2xl space-y-4 text-xs font-semibold">
                  <div className="border-b border-[#282b3d] pb-2 text-white font-bold uppercase tracking-wider text-[10px]">
                    Payment Mode Settings
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-white text-xs">Show Payment field</div>
                      <div className="text-[10px] text-slate-500 font-medium font-sans">Prompt payment channels in add sheets</div>
                    </div>
                    <button 
                      onClick={() => setShowPaymentField(!showPaymentField)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${showPaymentField ? 'bg-[#3b82f6]' : 'bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white transition-transform ${showPaymentField ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-white text-xs">Required field</div>
                      <div className="text-[10px] text-slate-500 font-medium font-sans">Enforce selecting a payment channel</div>
                    </div>
                    <button 
                      onClick={() => setRequirePaymentField(!requirePaymentField)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${requirePaymentField ? 'bg-[#3b82f6]' : 'bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white transition-transform ${requirePaymentField ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  {/* Add Mode Pill Option */}
                  <div className="pt-2">
                    {showAddModeInput ? (
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="e.g. Bank Transfer"
                          value={newModeName}
                          onChange={(e) => setNewModeName(e.target.value)}
                          className="flex-1 bg-[#13151f] border border-[#2a2d3f] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                        />
                        <button 
                          onClick={handleAddPaymentMode}
                          className="bg-[#3b82f6] text-white px-3 rounded-lg text-xs font-bold"
                        >
                          OK
                        </button>
                        <button 
                          onClick={() => setShowAddModeInput(false)}
                          className="bg-[#2a2d3f] text-slate-400 px-2 rounded-lg text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setShowAddModeInput(true)}
                        className="w-full py-2 border border-dashed border-[#282b3d] hover:border-slate-500 text-center rounded-xl text-slate-400 hover:text-white transition-colors"
                      >
                        + Add New Payment Mode
                      </button>
                    )}
                  </div>

                  {/* Payment Modes from this book list */}
                  <div className="space-y-2">
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-3">
                      Payment Modes inside Book
                    </div>

                    <div className="space-y-1.5">
                      {paymentModes.map((mode) => (
                        <div 
                          key={mode}
                          className="flex items-center justify-between p-2.5 bg-[#13151f] border border-[#282b3d] rounded-xl text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-slate-600 font-bold">═</span>
                            <span className="text-slate-300 font-bold">{mode}</span>
                          </div>
                          
                          <button 
                            onClick={() => handleDeletePaymentMode(mode)}
                            className="p-1 hover:bg-slate-800 text-red-500 hover:text-red-400 rounded-lg"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Categories and Maintenance Manager buttons */}
                <div className="bg-[#1e2230] border border-[#282b3d] p-4 rounded-2xl space-y-3.5 text-xs">
                  <button 
                    onClick={handleResetDatabase}
                    className="w-full py-3 bg-red-600 hover:bg-rose-600 text-white font-bold rounded-xl transition-all text-center uppercase tracking-wider text-xs cursor-pointer select-none"
                  >
                    Reset & Wipe Database
                  </button>
                </div>

              </div>
            </div>
          </div>
          )}

          {activeTab === 'welfare' && (
            <div className="animate-fadeIn">
              <header className="sticky top-0 z-30 bg-[#0d0f18]/80 backdrop-blur-xl border-b border-white/[0.04] px-4 pt-[calc(env(safe-area-inset-top,20px)+14px)] pb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 text-left">
                    <button 
                      onClick={() => {
                        setActiveBookId(null);
                        setActiveTab('cashbooks');
                      }}
                      className="w-10 h-10 flex items-center justify-center transition-all bg-transparent hover:opacity-80 cursor-pointer p-0 border-0"
                      title="Go back to Home"
                    >
                      <Star size={26} className="text-cyan-400 fill-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.95)] animate-pulse shrink-0" />
                    </button>
                    {isEditingUserName ? (
                      <input
                        type="text"
                        value={editUserNameValue}
                        onChange={(e) => setEditUserNameValue(e.target.value)}
                        onBlur={() => {
                          setIsEditingUserName(false);
                          if (editUserNameValue.trim()) {
                            setUserName(editUserNameValue.trim());
                            localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setIsEditingUserName(false);
                            if (editUserNameValue.trim()) {
                              setUserName(editUserNameValue.trim());
                              localStorage.setItem('smart_ledger_username', editUserNameValue.trim());
                            }
                          } else if (e.key === 'Escape') {
                            setIsEditingUserName(false);
                          }
                        }}
                        className="bg-[#1e2230] border border-[#3b82f6] text-sm font-black text-white px-2 py-0.5 rounded-lg w-24 font-sans focus:outline-none"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span 
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditingUserName(true);
                          setEditUserNameValue(userName);
                        }}
                        className="text-sm font-black text-slate-200 tracking-wide font-sans cursor-pointer hover:text-cyan-300 border-b border-dashed border-slate-500/50 hover:border-cyan-300 transition-colors"
                        title="Click here to change your profile name"
                      >
                        {userName}
                      </span>
                    )}
                  </div>
                  <span className="text-slate-600 font-mono text-xs">/</span>
                  <span className="text-xs font-black text-pink-400 bg-pink-950/15 border border-pink-500/20 px-2 py-0.5 rounded-lg" title="Welfare & Qarz">
                    Welfare & Qarz
                  </span>
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setShowMainMenuDropdown(!showMainMenuDropdown)}
                    className="p-1.5 hover:bg-[#252a3b] rounded-lg text-slate-300 transition-colors bg-transparent border-0 cursor-pointer"
                    title="Main Menu"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {showMainMenuDropdown && (
                    <>
                      <div 
                        className="fixed inset-0 z-40 bg-transparent" 
                        onClick={() => setShowMainMenuDropdown(false)} 
                      />
                      <div className="absolute right-0 top-10 bg-[#1e2230] border border-[#2d3247] rounded-2xl w-44 shadow-2xl py-1.5 z-50 text-xs text-slate-200">
                        <button
                          onClick={() => {
                            setIsNewBookModalOpen(true);
                            setShowMainMenuDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold text-blue-400 border-b border-white/[0.04] mb-1 pb-2 cursor-pointer"
                        >
                          <Plus size={14} className="text-blue-400 font-extrabold" />
                          <span>Create cash book</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('cashbooks');
                            setActiveBookId(null);
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'cashbooks' && !activeBookId ? 'text-indigo-400' : ''}`}
                        >
                          <BookOpen size={14} />
                          <span>Cashbooks</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('settings');
                            setShowMainMenuDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-[#252a3b] hover:text-white flex items-center gap-2.5 font-bold ${activeTab === 'settings' ? 'text-indigo-400' : ''}`}
                        >
                          <Settings size={14} />
                          <span>Settings</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </header>

              <div className="p-4">
                <WelfareUdhaarManager 
                  transactions={transactions} 
                  categories={categories} 
                  onAddTransaction={handleAddTransaction}
                  onUpdateTransaction={(tx) => {
                    const updatedTxs = transactions.map((t) => t.id === tx.id ? tx : t);
                    syncTransactions(updatedTxs);
                  }}
                  onDeleteTransaction={(id) => {
                    const updated = transactions.filter((t) => t.id !== id);
                    syncTransactions(updated);
                  }}
                />
              </div>
            </div>
          )}

        </div>

        {/***********************************************************
         * DRAWER SHEET MODULE : FILTERS DRAWER (Screenshot 3)
         ***********************************************************/}
        <AnimatePresence>
          {isFilterDrawerOpen && (
            <div className="fixed inset-0 z-50 flex items-end justify-center p-0">
              
              {/* Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsFilterDrawerOpen(false)}
                className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs"
              />

              {/* Sheet container */}
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="relative w-full max-w-md bg-[#1e2230] border-t border-[#2a2e42] rounded-t-3xl min-h-[400px] flex flex-col justify-between overflow-hidden shadow-2xl z-50"
              >
                
                {/* Drawer Header */}
                <header className="px-4 py-3 flex justify-between items-center bg-[#181a26]/80 border-b border-[#2a2e42]">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setIsFilterDrawerOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <span className="text-sm font-black text-white uppercase tracking-wider font-mono">Filters</span>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedDateFilter('All Time');
                      setSelectedTypeFilter('All');
                      setSelectedCategoryFilter('All');
                      setSelectedPaymentFilter('All');
                    }}
                    className="text-[10px] uppercase font-bold text-slate-500 hover:text-[#ea5d5d]"
                  >
                    Reset All
                  </button>
                </header>

                {/* Center Split Screen Body */}
                <div className="flex-1 flex overflow-hidden">
                  
                  {/* Left Column menu list picker */}
                  <div className="w-1/3 bg-[#13151f] border-r border-[#2d3247] flex flex-col font-mono text-[11px] font-bold">
                    {[
                      { key: 'Date', label: 'Date' },
                      { key: 'Entry Type', label: 'Entry Type' },
                      { key: 'Category', label: 'Category' },
                      { key: 'Payment Mode', label: 'Payment Mode' }
                    ].map((cat) => (
                      <button
                        key={cat.key}
                        onClick={() => setActiveFilterCategory(cat.key as any)}
                        className={`w-full text-left p-3.5 border-b border-[#2d3247] transition-all cursor-pointer ${
                          activeFilterCategory === cat.key 
                            ? 'bg-[#1e2230] text-blue-400 border-l-4 border-l-blue-400' 
                            : 'text-slate-450 hover:bg-[#1e2230]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Right Column checklist content values */}
                  <div className="w-2/3 p-4 bg-[#1e2230] overflow-y-auto space-y-3">
                    
                    {/* Active values for DATE */}
                    {activeFilterCategory === 'Date' && (
                      <div className="space-y-3.5 text-xs text-slate-300">
                        {['All Time', 'Today', 'Yesterday', 'This Month', 'Last Month'].map((opt) => (
                          <label key={opt} className="flex items-center justify-between cursor-pointer group">
                            <span>{opt}</span>
                            <input 
                              type="radio" 
                              name="date_filter"
                              checked={selectedDateFilter === opt}
                              onChange={() => setSelectedDateFilter(opt)}
                              className="w-4 h-4 text-blue-500 bg-slate-900 border-slate-700 rounded-full focus:ring-0"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Active values for ENTRY TYPE */}
                    {activeFilterCategory === 'Entry Type' && (
                      <div className="space-y-3.5 text-xs text-slate-300">
                        {['All', 'Cash In', 'Cash Out'].map((opt) => (
                          <label key={opt} className="flex items-center justify-between cursor-pointer">
                            <span>{opt}</span>
                            <input 
                              type="radio" 
                              name="type_filter"
                              checked={selectedTypeFilter === opt}
                              onChange={() => setSelectedTypeFilter(opt)}
                              className="w-4 h-4 text-blue-500 bg-slate-900 border-slate-700 focus:ring-0"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Active values for CATEGORY */}
                    {activeFilterCategory === 'Category' && (
                      <div className="space-y-3.5 text-xs text-slate-300">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Show All Categories</span>
                          <input 
                            type="radio" 
                            name="category_filter"
                            checked={selectedCategoryFilter === 'All'}
                            onChange={() => setSelectedCategoryFilter('All')}
                            className="w-4 h-4 text-blue-500 focus:ring-0"
                          />
                        </label>
                        {categories.map((opt) => (
                          <label key={opt.id} className="flex items-center justify-between cursor-pointer">
                            <span>{opt.name}</span>
                            <input 
                              type="radio" 
                              name="category_filter"
                              checked={selectedCategoryFilter === opt.name}
                              onChange={() => setSelectedCategoryFilter(opt.name)}
                              className="w-4 h-4 text-blue-500 focus:ring-0"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Active values for PAYMENT MODE */}
                    {activeFilterCategory === 'Payment Mode' && (
                      <div className="space-y-3.5 text-xs text-slate-300">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>All Channels</span>
                          <input 
                            type="radio" 
                            name="payment_filter"
                            checked={selectedPaymentFilter === 'All'}
                            onChange={() => setSelectedPaymentFilter('All')}
                            className="w-4 h-4 text-blue-500 focus:ring-0"
                          />
                        </label>
                        {paymentModes.map((opt) => (
                          <label key={opt} className="flex items-center justify-between cursor-pointer">
                            <span>{opt}</span>
                            <input 
                              type="radio" 
                              name="payment_filter"
                              checked={selectedPaymentFilter === opt}
                              onChange={() => setSelectedPaymentFilter(opt)}
                              className="w-4 h-4 text-blue-500 focus:ring-0"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                  </div>

                </div>

                {/* Footer Apply action button */}
                <footer className="p-4 bg-[#181a26]/80 border-t border-[#2a2e42] flex items-center justify-between gap-3">
                  <button 
                    onClick={() => {
                      setSelectedDateFilter('All Time');
                      setSelectedTypeFilter('All');
                      setSelectedCategoryFilter('All');
                      setSelectedPaymentFilter('All');
                      setIsFilterDrawerOpen(false);
                    }}
                    className="text-xs uppercase font-bold text-slate-400 hover:text-white"
                  >
                    Clear All
                  </button>
                  <button 
                    onClick={() => setIsFilterDrawerOpen(false)}
                    className="w-1/2 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs uppercase"
                  >
                    Apply Filters
                  </button>
                </footer>

              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * MICROPHONE BOLO VOICE ASSISTANT SHEET DRAWER
         ***********************************************************/}
        <AnimatePresence>
          {isVoiceOpen && (
            <div className="fixed inset-0 z-50 flex items-end justify-center">
              
              {/* Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsVoiceOpen(false)}
                className="fixed inset-0 bg-[#13151f]/90 backdrop-blur-sm"
              />

              {/* Speech Assistant Sheet */}
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="relative w-full max-w-md bg-[#1e2230] border-t border-[#2a2e42] rounded-t-3xl p-6 space-y-5 z-50 text-slate-100 flex flex-col justify-between"
              >
                
                {/* Header title */}
                <div className="flex justify-between items-center border-b border-[#282b3d] pb-3">
                  <div className="flex items-center gap-2">
                    <Volume2 className="text-blue-400 animate-bounce" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bolo Smart Assistant</span>
                  </div>
                  <button 
                    onClick={() => setIsVoiceOpen(false)}
                    className="p-1 hover:bg-slate-800 rounded-full text-slate-400"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Mic Soundwaves simulated loop */}
                <div className="py-2 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative w-20 h-20 rounded-full bg-blue-500/10 flex items-center justify-center text-white">
                    {/* Ring waveforms */}
                    <div className="absolute inset-0 rounded-full border border-blue-500/20 animate-ping" />
                    <div className="absolute inset-2 rounded-full border border-blue-400/20" />
                    <div className="w-14 h-14 rounded-full bg-[#3b82f6] flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <Mic size={24} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm font-bold text-white capitalize">
                      {voiceQuery || 'Say Something...'}
                    </div>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      {voiceLogMessage}
                    </p>
                  </div>
                </div>

                {/* Urdu simulated speech template commands */}
                <div className="space-y-2">
                  <div className="text-[10px] text-slate-500 uppercase font-black tracking-widest font-mono">
                    TAP STANDARD TEMPLATE TO DICTATE IN SECONDS
                  </div>

                  <div className="space-y-2">
                    {[
                      { icon: '🚜', text: 'Siment sand aur raet khareeda 50000 rupees' },
                      { icon: '🧱', text: 'Advance from customer Rana Iqbal received 200000' },
                      { icon: '⚒️', text: 'Daily wages to labor paid 24000 rupees' }
                    ].map((pill, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSimulatedVoiceCommand(pill.text)}
                        className="w-full text-left p-3.5 bg-[#13151f] hover:bg-slate-800 border border-[#2d3247] rounded-2xl flex items-center gap-2.5 text-xs font-semibold cursor-pointer select-none"
                      >
                        <span className="text-sm">{pill.icon}</span>
                        <span className="text-slate-350">{pill.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * NEW CASHBOOK CREATION MODAL VIEW
         ***********************************************************/}
        <AnimatePresence>
          {isNewBookModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div 
                onClick={() => setIsNewBookModalOpen(false)}
                className="fixed inset-0 bg-slate-950/80 backdrop-blur-[2px]"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-[420px] bg-[#1d2130] border border-[#2c3147] rounded-[32px] p-7 space-y-6 z-50 shadow-2xl"
              >
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-widest font-mono">CREATE CASHBOOK</h3>
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">Setup separate accounts ledger (e.g. Bricks Shop, Home expenses)</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] text-slate-400 font-bold uppercase tracking-widest font-mono">BOOK TITLE / NAME</label>
                  <input 
                    type="text" 
                    value={newBookName}
                    onChange={(e) => setNewBookName(e.target.value)}
                    placeholder="Name:- Xxxxx Xxxxxx"
                    className="w-full bg-[#11141e] border border-[#2d3247] px-4 py-3.5 rounded-2xl text-xs text-white focus:outline-none focus:border-slate-500 placeholder-slate-600 font-mono transition-all"
                  />
                </div>

                <div className="flex justify-end items-center gap-5 pt-2">
                  <button 
                    onClick={() => setIsNewBookModalOpen(false)}
                    className="px-6 py-2 bg-transparent border border-[#2d3247] text-slate-300 hover:text-white rounded-full text-xs font-semibold cursor-pointer hover:bg-slate-850/40 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleCreateBook}
                    className="text-white hover:text-blue-400 font-extrabold text-xs cursor-pointer tracking-wider uppercase bg-transparent border-0 outline-none"
                  >
                    Create
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * PWA OUTCOME TOAST
         ***********************************************************/}
        <AnimatePresence>
          {fallbackToastMessage && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-sm">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                className="bg-[#0e1624]/95 border border-cyan-500/30 text-white px-5 py-4 rounded-2xl flex gap-3 text-xs shadow-[0_4px_30px_rgba(6,182,212,0.15)] backdrop-blur-xl"
              >
                <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 self-center">
                  <Download size={14} />
                </div>
                <div className="flex-1 text-[#a5b4fc] pr-2">
                  <div className="font-extrabold text-[#06b6d4] uppercase tracking-wider text-[10px] mb-1">Easy Install</div>
                  {fallbackToastMessage}
                </div>
                <button 
                  onClick={() => setFallbackToastMessage(null)}
                  className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white shrink-0 self-start cursor-pointer mt-0.5"
                >
                  <X size={14} />
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * SECURE DELETE TRANSACTION CONFIRMATION MODAL (LIQUID GLASS)
         ***********************************************************/}
        <AnimatePresence>
          {txToConfirmDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div 
                onClick={() => setDeleteConfirmTxId(null)}
                className="fixed inset-0 bg-[#07080d]/80 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-[370px] bg-gradient-to-b from-white/[0.04] to-white/[0.015] backdrop-blur-xl border border-white/[0.08] hover:border-cyan-500/20 rounded-3xl p-6 space-y-5 z-50 shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
              >
                {/* Header title */}
                <div className="flex items-center gap-3 border-b border-white/[0.05] pb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                    <Trash2 size={16} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider font-mono">Delete Transaction</h3>
                    <p className="text-[9px] text-[#848fa8] mt-0.5 font-bold uppercase tracking-widest font-sans">Are you sure?</p>
                  </div>
                </div>

                {/* Content info */}
                <div className="space-y-4 font-sans">
                  <div className="bg-[#10121d]/60 border border-white/[0.03] rounded-2xl p-4.5 space-y-3.5 shadow-inner">
                    {/* Notes/Remark */}
                    <div>
                      <span className="text-[9px] text-[#555a73] font-bold uppercase tracking-wider font-mono">Description / Remarks</span>
                      <p className="text-xs font-extrabold text-slate-100 mt-1 line-clamp-2">
                        {txToConfirmDelete.notes || 'No description listed'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Category */}
                      <div>
                        <span className="text-[9px] text-[#555a73] font-bold uppercase tracking-wider font-mono block">Category</span>
                        <span className="inline-block text-[10px] bg-white/[0.04] border border-white/[0.06] text-slate-205 font-bold px-2 py-0.5 rounded-lg mt-1 font-mono uppercase">
                          {txToConfirmDelete.category}
                        </span>
                      </div>

                      {/* Payment mode */}
                      {txToConfirmDelete.paymentMode && (
                        <div>
                          <span className="text-[9px] text-[#555a73] font-bold uppercase tracking-wider font-mono block">Payment Mode</span>
                          <span className="inline-block text-[10px] bg-blue-950/30 border border-blue-900/30 text-blue-400 font-bold px-2 py-0.5 rounded-lg mt-1">
                            {txToConfirmDelete.paymentMode}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Amount & Type with glass accent */}
                    <div className="border-t border-white/[0.04] pt-3.5 flex items-center justify-between">
                      <span className="text-[9px] text-[#555a73] font-bold uppercase tracking-wider font-mono">Amount</span>
                      <div className={`text-base font-black font-mono tracking-tight flex items-center gap-1 ${
                        txToConfirmDelete.type === 'income' ? 'text-[#1fb887]' : 'text-[#ea5d5d]'
                      }`}>
                        <span>{txToConfirmDelete.type === 'income' ? '+' : '-'}</span>
                        <span>{txToConfirmDelete.amount.toLocaleString()}</span>
                        <span className="text-[11px] font-sans font-bold text-slate-400">Rs</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[9px] text-[#ea5d5d]/85 font-semibold text-center font-mono leading-normal uppercase bg-red-500/5 border border-red-500/10 p-2 rounded-xl">
                    ⚠️ warning: this transaction item cannot be recovered.
                  </p>
                </div>

                {/* Cancel / Confirm actions */}
                <div className="flex items-center gap-3 pt-1">
                  <button 
                    onClick={() => setDeleteConfirmTxId(null)}
                    className="flex-1 py-2.5 bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.06] text-slate-300 hover:text-white rounded-xl text-xs font-bold font-sans cursor-pointer transition-all text-center select-none"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleActualDeleteTransaction(txToConfirmDelete.id)}
                    className="flex-1 py-2.5 bg-gradient-to-r from-red-500/80 to-rose-600/80 hover:from-red-500 hover:to-rose-600 text-white font-extrabold uppercase tracking-wide text-[11px] rounded-xl shadow-[0_4px_15px_rgba(239,68,68,0.22)] hover:shadow-[0_4px_20px_rgba(239,68,68,0.35)] cursor-pointer transition-all text-center select-none"
                  >
                    Confirm Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * SECURE DELETE CASHBOOK CONFIRMATION MODAL (LIQUID GLASS)
         ***********************************************************/}
        <AnimatePresence>
          {bookToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div 
                onClick={() => {
                  setBookToDelete(null);
                  setDeleteConfirmationName('');
                }}
                className="fixed inset-0 bg-[#07080d]/85 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-[420px] bg-gradient-to-b from-[#140b0b] to-[#0a0505] border border-red-500/25 rounded-3xl p-7 space-y-6 z-50 shadow-[0_0_50px_rgba(239,68,68,0.22)]"
              >
                <div className="flex items-center gap-3.5 border-b border-red-500/10 pb-4">
                  <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                    <Trash2 size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">Delete Cashbook</h3>
                    <p className="text-[9px] text-red-500/80 mt-0.5 font-bold uppercase tracking-widest font-sans">Confirmation Protection</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-slate-300 leading-normal font-sans font-medium">
                    You are deleting Cashbook: <strong className="text-red-400 bg-red-950/20 px-3 py-1.5 rounded-lg border border-red-950/30 font-extrabold max-w-full block truncate mt-1 text-center">{bookToDelete.name}</strong>
                  </p>
                  
                  <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-4 space-y-1.5">
                    <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider font-mono">⚠️ Permanent Deletion</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                      This will permanently erase all ledger transactions, custom inputs, and account data for this book. This action is absolutely irreversible.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] text-[#848fa8] font-bold uppercase tracking-widest font-mono block">
                    Type the exact name to confirm:
                  </label>
                  <input 
                    type="text" 
                    value={deleteConfirmationName}
                    onChange={(e) => setDeleteConfirmationName(e.target.value)}
                    placeholder={bookToDelete.name}
                    className="w-full bg-[#0d0909] border border-red-500/20 hover:border-red-500/30 focus:border-red-500/50 px-4 py-3.5 rounded-2xl text-xs text-red-200 focus:outline-none placeholder-slate-700 font-mono transition-all text-center tracking-wide"
                    autoFocus
                  />
                </div>

                <div className="flex justify-end items-center gap-4 pt-2">
                  <button 
                    onClick={() => {
                      setBookToDelete(null);
                      setDeleteConfirmationName('');
                    }}
                    className="px-6 py-2.5 bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.06] text-slate-300 hover:text-white rounded-full text-xs font-semibold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleConfirmDeleteBook}
                    disabled={deleteConfirmationName.trim() !== bookToDelete.name.trim()}
                    className={`px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider select-none transition-all ${
                      deleteConfirmationName.trim() === bookToDelete.name.trim() 
                        ? 'bg-red-500 hover:bg-red-600 text-white cursor-pointer hover:shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                        : 'bg-red-950/20 border border-red-950/40 text-red-900/60 cursor-not-allowed'
                    }`}
                  >
                    Confirm Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * SECURE RESET CASHBOOK CONFIRMATION MODAL (LIQUID GLASS)
         ***********************************************************/}
        <AnimatePresence>
          {bookToReset && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div 
                onClick={() => {
                  setBookToReset(null);
                  setResetConfirmationName('');
                }}
                className="fixed inset-0 bg-[#07080d]/85 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-[420px] bg-gradient-to-b from-[#14120b] to-[#0a0905] border border-amber-500/25 rounded-3xl p-7 space-y-6 z-50 shadow-[0_0_50px_rgba(245,158,11,0.18)]"
              >
                <div className="flex items-center gap-3.5 border-b border-amber-500/10 pb-4">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <RotateCcw size={20} className="animate-spin-slow" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">Reset Ledger Book</h3>
                    <p className="text-[9px] text-amber-500/80 mt-0.5 font-bold uppercase tracking-widest font-sans">Clear Protection</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-slate-300 leading-normal font-sans font-medium">
                    You are clearing all transactions in: <strong className="text-amber-400 bg-amber-950/20 px-3 py-1.5 rounded-lg border border-amber-950/30 font-extrabold max-w-full block truncate mt-1 text-center">{bookToReset.name}</strong>
                  </p>
                  
                  <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-4 space-y-1.5">
                    <p className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">⚠️ Clear Book Entries</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                      This will permanently erase all ledger records, transactions, incomes, and expenses for this book. The cashbook list itself will remain. This action is absolutely irreversible.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] text-[#848fa8] font-bold uppercase tracking-widest font-mono block">
                    Type the exact name to confirm:
                  </label>
                  <input 
                    type="text" 
                    value={resetConfirmationName}
                    onChange={(e) => setResetConfirmationName(e.target.value)}
                    placeholder={bookToReset.name}
                    className="w-full bg-[#0d0d09] border border-amber-500/20 hover:border-amber-500/30 focus:border-amber-500/50 px-4 py-3.5 rounded-2xl text-xs text-amber-200 focus:outline-none placeholder-slate-700 font-mono transition-all text-center tracking-wide"
                    autoFocus
                  />
                </div>

                <div className="flex justify-end items-center gap-4 pt-2">
                  <button 
                    onClick={() => {
                      setBookToReset(null);
                      setResetConfirmationName('');
                    }}
                    className="px-6 py-2.5 bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.06] text-slate-300 hover:text-white rounded-full text-xs font-semibold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleConfirmResetBook}
                    disabled={resetConfirmationName.trim() !== bookToReset.name.trim()}
                    className={`px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider select-none transition-all ${
                      resetConfirmationName.trim() === bookToReset.name.trim() 
                        ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer hover:shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                        : 'bg-amber-950/20 border border-amber-950/40 text-amber-900/60 cursor-not-allowed'
                    }`}
                  >
                    Wipe Ledger
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * EDIT / RENAME CASHBOOK TITLE MODAL (LIQUID GLASS)
         ***********************************************************/}
        <AnimatePresence>
          {bookToRename && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div 
                onClick={() => {
                  setBookToRename(null);
                  setRenameBookValue('');
                }}
                className="fixed inset-0 bg-[#07080d]/85 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-[420px] bg-gradient-to-b from-[#0e1624] to-[#040912] border border-cyan-500/25 rounded-3xl p-7 space-y-6 z-50 shadow-[0_0_50px_rgba(6,182,212,0.18)]"
              >
                <div className="flex items-center gap-3.5 border-b border-cyan-500/10 pb-4">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                    <Pen size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">Rename Ledger Book</h3>
                    <p className="text-[9px] text-cyan-500/80 mt-0.5 font-bold uppercase tracking-widest font-sans">Title Customization</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-400 leading-normal font-sans">
                    Rename ledger book from <strong className="text-white bg-white/5 border border-white/10 px-2 py-1 rounded">{bookToRename.name}</strong> to:
                  </p>
                  <input 
                    type="text" 
                    value={renameBookValue}
                    onChange={(e) => setRenameBookValue(e.target.value)}
                    placeholder="E.g. Bricks Shop Ledger"
                    className="w-full bg-[#040810] border border-cyan-500/30 hover:border-cyan-500/50 focus:border-cyan-500/80 px-4 py-3.5 rounded-2xl text-xs text-cyan-200 focus:outline-none placeholder-slate-700 font-bold transition-all text-center tracking-wide"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleConfirmRenameBook();
                      }
                    }}
                  />
                </div>

                <div className="flex justify-between items-center gap-3 pt-2">
                  <button 
                    onClick={(e) => {
                      const idToDelete = bookToRename.id;
                      setBookToRename(null);
                      setRenameBookValue('');
                      handleDeleteBook(idToDelete, e);
                    }}
                    className="px-4 py-2 bg-red-950/20 border border-red-500/30 hover:bg-red-900/40 hover:border-red-500/60 text-red-400 hover:text-red-200 rounded-full text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-[0_2px_10px_rgba(239,68,68,0.1)] shrink-0 select-none"
                    title="Delete this book and all its records"
                  >
                    <Trash2 size={12} className="stroke-[2.5]" />
                    <span>Delete Book</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setBookToRename(null);
                        setRenameBookValue('');
                      }}
                      className="px-5 py-2.5 bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.06] text-slate-300 hover:text-white rounded-full text-xs font-semibold cursor-pointer transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleConfirmRenameBook}
                      disabled={!renameBookValue.trim() || renameBookValue.trim() === bookToRename.name.trim()}
                      className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider select-none transition-all ${
                        renameBookValue.trim() && renameBookValue.trim() !== bookToRename.name.trim()
                          ? 'bg-cyan-500 hover:bg-cyan-600 text-white cursor-pointer hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                          : 'bg-cyan-950/20 border border-cyan-950/40 text-cyan-900/60 cursor-not-allowed'
                      }`}
                    >
                      Save
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/***********************************************************
         * FULL PAGE ANALYTICS & CHARTS OVERLAY (VIEW REPORTS)
         ***********************************************************/}
        <AnimatePresence>
          {showReportOverlay && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-[#13151f] px-4 pt-[calc(env(safe-area-inset-top,20px)+16px)] pb-4 flex flex-col">
              <header className="flex justify-between items-center border-b border-[#2d3247] pb-3 mb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <ChevronLeft 
                    id="close-reports-arrow"
                    className="text-slate-400 hover:text-white cursor-pointer" 
                    onClick={() => setShowReportOverlay(false)}
                  />
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">Analytics Report</h3>
                    <p className="text-[10px] text-indigo-400 mt-0.5 uppercase tracking-widest font-black leading-none font-sans">
                      {activeBookObj.name}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowReportOverlay(false)}
                  className="p-1 hover:bg-[#1e2230] rounded-full text-slate-400 hover:text-white text-xs shrink-0"
                >
                  Close
                </button>
              </header>

              <div className="flex-1 overflow-y-auto space-y-4 pb-14 text-xs">
                
                {/* Reports visual component render */}
                <FinancialReport 
                  transactions={transactions.filter(t => t.bookId === activeBookId || (!t.bookId && activeBookId === 'book-1'))} 
                  categories={categories} 
                />

              </div>
            </div>
          )}
        </AnimatePresence>

      </div>

      {/***********************************************************
       * GLOBAL INTEGRATED NEW TRANSACTION INPUT MODAL
       ***********************************************************/}
      <AddEntryModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTransaction(null);
          setModalForcedType(null);
        }}
        categories={categories}
        onSave={editingTransaction ? handleUpdateTransaction : handleAddTransaction}
        initialEntry={editingTransaction}
        forcedType={modalForcedType}
        paymentModes={paymentModes}
      />

    </div>
  );
}
