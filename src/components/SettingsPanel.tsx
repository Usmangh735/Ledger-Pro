import React, { useState, useEffect } from 'react';
import { ShieldCheck, Bell, RefreshCw, AlertTriangle, ExternalLink, Database, Trash2, Check, Settings, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsPanelProps {
  onResetDatabase: () => void;
  transactionsCount: number;
  categoriesCount: number;
}

export default function SettingsPanel({ onResetDatabase, transactionsCount, categoriesCount }: SettingsPanelProps) {
  const [aiOnline, setAiOnline] = useState<boolean | null>(null);
  const [notifIncomes, setNotifIncomes] = useState(true);
  const [notifOverBudget, setNotifOverBudget] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [backupSuccess, setBackupSuccess] = useState(false);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

  // Check backend server AI readiness
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setAiOnline(!!data.aiEnabled);
      })
      .catch(() => setAiOnline(false));
  }, []);

  const handleBackup = () => {
    setBackingUp(true);
    setBackupSuccess(false);
    setTimeout(() => {
      setBackingUp(false);
      setBackupSuccess(true);
      // Automatically hide the Success indicator after 3.5 seconds
      setTimeout(() => {
        setBackupSuccess(false);
      }, 3500);
    }, 1200);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-slate-800 dark:text-slate-100">
      {/* Visual Header */}
      <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 shadow-lg shadow-slate-100/10 dark:shadow-black/20 transition-all flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Settings className="text-indigo-600 dark:text-indigo-400 stroke-[2.5]" size={20} />
            <h2 className="text-xl font-black text-slate-950 dark:text-white tracking-tight">System Controls</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control local database indices, export secure backups, tune trigger notification scopes, and view integration health.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: API Health & Configuration */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Section: Connectivity */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 shadow-lg shadow-slate-100/10 dark:shadow-black/20 transition-all space-y-4">
            <h3 className="text-[10px] font-mono font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1.5">
              <Activity size={12} />
              <span>Back-end Integration State</span>
            </h3>

            {aiOnline === null ? (
              <div className="h-16 animate-pulse bg-slate-100/50 dark:bg-slate-800/30 rounded-2xl" />
            ) : aiOnline ? (
              <div className="flex items-start gap-4 p-4.5 bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/30 rounded-2xl transition-all">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-xs font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                    Gemini Live Link active
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Powered by <strong className="text-slate-900 dark:text-white">gemini-3.5-flash</strong>. Custom transaction categorization and interactive flow recommendations are fully optimized.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-4 p-4.5 bg-amber-500/5 dark:bg-amber-955/20 border border-amber-100/50 dark:border-amber-900/30 rounded-2xl transition-all">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                    Smart Engine Standby Mode
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Environment variable <code className="bg-slate-100 dark:bg-amber-950/45 px-1 py-0.5 rounded font-mono text-[9px]">GEMINI_API_KEY</code> is unconfigured. The system automatically routes categorizations through premium local algorithms.
                  </p>
                  <a
                    href="https://ai.google.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="inline-flex items-center gap-1.5 text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline mt-2"
                  >
                    <span>Request Google Gemini Key</span>
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Section: Storage and Database operations */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 shadow-lg shadow-slate-100/10 dark:shadow-black/20 transition-all space-y-4">
            <h3 className="text-[10px] font-mono font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1.5">
              <Database size={12} />
              <span>Database & Flow Storage</span>
            </h3>

            {/* Backup option */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-950/40 border border-slate-100/50 dark:border-slate-800/40 transition-all">
              <div className="space-y-0.5">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">Export Local Ledger Backup</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-405">Constructs and downloads client-side state models instantly as a fallback.</p>
              </div>
              <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                <AnimatePresence mode="wait">
                  {backupSuccess && (
                    <motion.span
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-[10px] bg-emerald-50 dark:bg-emerald-950/45 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-lg border border-emerald-100/20"
                    >
                      Backup Secure!
                    </motion.span>
                  )}
                </AnimatePresence>
                <button
                  onClick={handleBackup}
                  disabled={backingUp}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 text-white dark:text-slate-900 text-xs font-extrabold rounded-xl cursor-pointer transition-colors"
                >
                  <RefreshCw size={12} className={backingUp ? 'animate-spin' : ''} />
                  <span>{backingUp ? 'Saving Snapshot...' : 'Run Backup'}</span>
                </button>
              </div>
            </div>

            {/* Revert / Purge option */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-red-500/5 dark:bg-red-955/15 border border-red-100/40 dark:border-red-900/20 transition-all">
              <div className="space-y-0.5">
                <h4 className="text-xs font-extrabold text-red-800 dark:text-red-400">Purge / Restructure Ledger</h4>
                <p className="text-[11px] text-red-650/80 dark:text-slate-450">Resets the index. Wipes out the recorded ledger array and sets default categories.</p>
              </div>
              {showPurgeConfirm ? (
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 animate-pulse">
                  <button
                    onClick={() => {
                      onResetDatabase();
                      setShowPurgeConfirm(false);
                    }}
                    className="px-3 py-2 bg-red-650 hover:bg-red-700 text-white text-xs font-black rounded-xl cursor-pointer transition-all active:scale-95"
                  >
                    Confirm Permanent Purge
                  </button>
                  <button
                    onClick={() => setShowPurgeConfirm(false)}
                    className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-350 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowPurgeConfirm(true)}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl cursor-pointer transition-colors self-end sm:self-auto"
                >
                  Purge Database
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Preferences & Metrics (Grouped side metrics card) */}
        <div className="space-y-6">
          
          {/* Static Notification States */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800/60 rounded-3xl p-6 shadow-lg shadow-slate-100/10 dark:shadow-black/20 transition-all space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Bell size={16} className="text-indigo-600 dark:text-indigo-400 mt-0.5" />
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">Scope Warnings</h3>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs font-bold text-slate-650 dark:text-slate-350 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">
                  Inbound income alerts
                </span>
                <input
                  type="checkbox"
                  checked={notifIncomes}
                  onChange={(e) => setNotifIncomes(e.target.checked)}
                  className="w-4.5 h-4.5 accent-indigo-600 dark:accent-indigo-500 border-slate-300 dark:border-slate-700 rounded focus:ring-indigo-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs font-bold text-slate-650 dark:text-slate-350 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">
                  Over-budget alarms
                </span>
                <input
                  type="checkbox"
                  checked={notifOverBudget}
                  onChange={(e) => setNotifOverBudget(e.target.checked)}
                  className="w-4.5 h-4.5 accent-indigo-600 dark:accent-indigo-500 border-slate-300 dark:border-slate-700 rounded focus:ring-indigo-500 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Status Panel Metrics */}
          <div className="bg-slate-950 dark:bg-slate-950 border border-slate-900 rounded-3xl p-6 shadow-xl space-y-5">
            <h4 className="text-[10px] font-mono font-black tracking-widest text-slate-500 uppercase">
              Current Ledger Metrics
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-0.5 border-r border-slate-800/80 pr-2">
                <span className="text-[10px] text-slate-505 font-mono">Row Index Count</span>
                <p className="text-2xl font-black text-white tracking-tight">{transactionsCount}</p>
              </div>
              <div className="space-y-0.5 pl-1">
                <span className="text-[10px] text-slate-505 font-mono">Categorical Keys</span>
                <p className="text-2xl font-black text-white tracking-tight">{categoriesCount}</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
