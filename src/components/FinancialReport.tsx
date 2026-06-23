import React, { useState, useMemo } from 'react';
import { Transaction, Category } from '../types';
import { Calendar, Filter, PieChart, TrendingUp, Info } from 'lucide-react';
import { motion } from 'motion/react';
import CategoryIcon from './CategoryIcon';

interface FinancialReportProps {
  transactions: Transaction[];
  categories: Category[];
}

type DateFilterType = 'all' | '7days' | 'month' | 'last_month' | 'year';

export default function FinancialReport({ transactions, categories }: FinancialReportProps) {
  const [dateFilter, setDateFilter] = useState<DateFilterType>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [chartType, setChartType] = useState<'expense' | 'income'>('expense');

  // Filter transactions based on selection
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // Category filter
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) {
        return false;
      }

      // Date calculations
      const txDate = new Date(tx.date);
      const today = new Date();
      
      if (dateFilter === '7days') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(today.getDate() - 7);
        return txDate >= sevenDaysAgo;
      }
      
      if (dateFilter === 'month') {
        return txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
      }

      if (dateFilter === 'last_month') {
        const prevMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
        const year = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
        return txDate.getMonth() === prevMonth && txDate.getFullYear() === year;
      }

      if (dateFilter === 'year') {
        return txDate.getFullYear() === today.getFullYear();
      }

      return true;
    });
  }, [transactions, dateFilter, selectedCategory]);

  // Aggregate stats
  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    
    filteredTransactions.forEach((tx) => {
      if (tx.type === 'income') income += tx.amount;
      else expenses += tx.amount;
    });

    return {
      income,
      expenses,
      balance: income - expenses
    };
  }, [filteredTransactions]);

  // Group by category for Pie Chart
  const categoryChartData = useMemo(() => {
    const list = filteredTransactions.filter((tx) => tx.type === chartType);
    const groups: { [key: string]: number } = {};

    list.forEach((tx) => {
      groups[tx.category] = (groups[tx.category] || 0) + tx.amount;
    });

    const unsortedData = Object.keys(groups).map((name) => {
      const catConfig = categories.find((c) => c.name === name);
      return {
        name,
        value: groups[name],
        color: catConfig?.color || '#94A3B8',
        icon: catConfig?.icon || 'Tag',
        percent: 0
      };
    });

    const sumVal = unsortedData.reduce((sum, item) => sum + item.value, 0);
    
    return unsortedData
      .map((item) => ({
        ...item,
        percent: sumVal > 0 ? (item.value / sumVal) * 100 : 0
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, chartType, categories]);

  // Monthly breakdown trend calculations (Last 6 Months)
  const trendData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    // Group transactions by YYYY-MM
    const groups: { [monthKey: string]: { income: number; expenses: number } } = {};

    // Standardize timeline keys
    // Generate latest 6 months keys
    const result = [];
    const today = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const yr = d.getFullYear();
      const mo = d.getMonth();
      const label = `${months[mo]} ${yr.toString().slice(-2)}`;
      const key = `${yr}-${(mo + 1).toString().padStart(2, '0')}`;
      groups[key] = { income: 0, expenses: 0 };
      result.push({ key, label, income: 0, expenses: 0 });
    }

    // Populate
    transactions.forEach((tx) => {
      const txD = new Date(tx.date);
      const txKey = `${txD.getFullYear()}-${(txD.getMonth() + 1).toString().padStart(2, '0')}`;
      
      if (groups[txKey]) {
        if (tx.type === 'income') {
          groups[txKey].income += tx.amount;
        } else {
          groups[txKey].expenses += tx.amount;
        }
      }
    });

    // Map back
    return result.map((item) => ({
      ...item,
      income: groups[item.key]?.income || 0,
      expenses: groups[item.key]?.expenses || 0
    }));
  }, [transactions]);

  // Compute maximum values to scale the vector charts correctly
  const maxTrendVal = useMemo(() => {
    let max = 100;
    trendData.forEach((d) => {
      if (d.income > max) max = d.income;
      if (d.expenses > max) max = d.expenses;
    });
    return max * 1.15; // 15% buffer
  }, [trendData]);

  // Custom Pie Donut segments generation
  const donutSegments = useMemo(() => {
    let currentAngle = 0;
    return categoryChartData.map((d) => {
      const startAngle = currentAngle;
      const arcAngle = (d.percent / 100) * 360;
      currentAngle += arcAngle;
      return {
        ...d,
        startAngle,
        endAngle: currentAngle
      };
    });
  }, [categoryChartData]);

  // Help SVG coordinate helper for donut chart path
  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const getDonutPath = (startAngle: number, endAngle: number, radius: number, innerRadius: number) => {
    const startRad = ((startAngle - 90) * Math.PI) / 180;
    const endRad = ((endAngle - 90) * Math.PI) / 180;

    const x1_out = 150 + radius * Math.cos(startRad);
    const y1_out = 150 + radius * Math.sin(startRad);
    const x2_out = 150 + radius * Math.cos(endRad);
    const y2_out = 150 + radius * Math.sin(endRad);

    const x1_in = 150 + innerRadius * Math.cos(startRad);
    const y1_in = 150 + innerRadius * Math.sin(startRad);
    const x2_in = 150 + innerRadius * Math.cos(endRad);
    const y2_in = 150 + innerRadius * Math.sin(endRad);

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return `
      M ${x1_out} ${y1_out}
      A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2_out} ${y2_out}
      L ${x2_in} ${y2_in}
      A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x1_in} ${y1_in}
      Z
    `;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Visual Header & Filters Panel */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-950 tracking-tight">Financial Summary & Metrics</h2>
            <p className="text-sm text-slate-500 mt-0.5">Filter time bounds and target categories to audit flow structures</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Filter Group Date Range */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 shrink-0">
              <Calendar size={13} className="text-slate-400" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
                className="bg-transparent font-medium border-none focus:outline-none cursor-pointer text-slate-700"
              >
                <option value="all">All-Time Transactions</option>
                <option value="7days">Last 7 Days</option>
                <option value="month">This Month</option>
                <option value="last_month">Last Month</option>
                <option value="year">This Year (YTD)</option>
              </select>
            </div>

            {/* Filter Categories */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 shrink-0">
              <Filter size={13} className="text-slate-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-transparent font-medium border-none focus:outline-none cursor-pointer max-w-[130px]"
              >
                <option value="all">Every Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Small Metric Ribbon */}
        <div className="grid grid-cols-3 gap-4 border-t border-slate-100 mt-6 pt-6">
          <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100/50">
            <span className="text-[10px] font-mono font-bold tracking-wider text-emerald-500 uppercase">Filtered Inbound</span>
            <p className="text-lg font-bold text-slate-900 mt-1">{totals.income.toLocaleString()} €</p>
          </div>
          <div className="bg-red-50/50 rounded-xl p-3 border border-red-100/50">
            <span className="text-[10px] font-mono font-bold tracking-wider text-red-500 uppercase">Filtered Outbound</span>
            <p className="text-lg font-bold text-slate-900 mt-1">{totals.expenses.toLocaleString()} €</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
            <span className="text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">Margin Cushion</span>
            <p className={`text-lg font-bold mt-1 ${totals.balance >= 0 ? 'text-slate-900' : 'text-red-600'}`}>
              {totals.balance.toLocaleString()} €
            </p>
          </div>
        </div>
      </div>

      {/* Primary Graphs & Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph Area 1 : Category Distribution Pie (Donut) Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <PieChart size={18} className="text-slate-900 animate-pulse" />
              <h3 className="font-semibold text-slate-950 text-base">Category Distribution</h3>
            </div>

            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setChartType('expense')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  chartType === 'expense'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Expense
              </button>
              <button
                onClick={() => setChartType('income')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  chartType === 'income'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Income
              </button>
            </div>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="h-72 border border-dashed border-slate-100 rounded-xl flex flex-col justify-center items-center text-slate-400">
              <Info size={28} className="text-slate-300 mb-2" />
              <p className="text-sm font-medium">No {chartType} events recorded on selected filter bounds</p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 min-h-[290px]">
              {/* Pie SVG */}
              <div className="relative w-[210px] h-[210px] shrink-0">
                <svg width="210" height="210" viewBox="0 0 300 300" className="rotate-[-45deg] scale-100">
                  {donutSegments.map((seg, i) => {
                    // Don't draw if 0% or edge-case
                    if (seg.percent <= 0) return null;
                    const path = getDonutPath(seg.startAngle, seg.endAngle, 135, 88);
                    
                    return (
                      <path
                        key={seg.name}
                        d={path}
                        fill={seg.color}
                        className="hover:brightness-95 hover:stroke-white hover:stroke-[2px] transition-all duration-300 cursor-pointer"
                      />
                    );
                  })}
                  
                  {/* Outer delicate guidelines */}
                  <circle cx="150" cy="150" r="142" fill="none" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                </svg>

                {/* Donut Center Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-mono tracking-widest text-slate-400 font-bold uppercase">TOTAL</span>
                  <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {(chartType === 'expense' ? totals.expenses : totals.income).toLocaleString(undefined, { maximumFractionDigits: 0 })} €
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 mt-0.5 capitalize">{chartType}s</span>
                </div>
              </div>

              {/* Chart Legends list */}
              <div className="flex-1 w-full space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
                {categoryChartData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between p-2 rounded-xl bg-slate-50/50 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                    <div className="flex items-center gap-2">
                      <div
                        style={{ backgroundColor: `${d.color}15`, color: d.color }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      >
                        <CategoryIcon name={d.icon} size={14} />
                      </div>
                      <span className="text-xs font-semibold text-slate-800 tracking-tight truncate max-w-[120px]">
                        {d.name}
                      </span>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-900">{d.value.toLocaleString(undefined, { minimumFractionDigits: 0 })} €</p>
                      <p className="text-[9px] font-mono font-semibold text-slate-400">{d.percent.toFixed(1)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Graph Area 2 : Six-Month Financial Trends bar visualizer */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp size={18} className="text-slate-950 animate-pulse" />
            <h3 className="font-semibold text-slate-950 text-base">Monthly Trends</h3>
          </div>

          <div className="h-72 w-full mt-4">
            <svg viewBox="0 0 500 240" className="w-full h-full" filter="drop-shadow(0 1px 1px rgba(0,0,0,0.02))">
              {/* grid lines */}
              <line x1="35" y1="20" x2="480" y2="20" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="35" y1="80" x2="480" y2="80" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="35" y1="140" x2="480" y2="140" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="35" y1="200" x2="480" y2="200" stroke="#E2E8F0" strokeWidth="1.5" />

              {/* left axis markers */}
              <text x="5" y="24" className="text-[9px] font-mono fill-slate-400 font-bold">Max</text>
              <text x="5" y="112" className="text-[9px] font-mono fill-slate-400 font-semibold">{(maxTrendVal / 2).toFixed(0)} €</text>
              <text x="18" y="204" className="text-[9px] font-mono fill-slate-400 font-bold">0 €</text>

              {/* Bars rendering */}
              {trendData.map((d, index) => {
                const step = 430 / trendData.length;
                const columnX = 55 + index * step;
                
                // Heights scaled
                const incomeH = (d.income / maxTrendVal) * 180;
                const expenseH = (d.expenses / maxTrendVal) * 180;

                // Adjust zero minimums
                const incHeight = Math.max(incomeH, d.income > 0 ? 3 : 0);
                const expHeight = Math.max(expenseH, d.expenses > 0 ? 3 : 0);

                return (
                  <g key={d.key} className="group cursor-pointer">
                    {/* Tooltip background on hover */}
                    <rect x={columnX - 18} y="10" width="46" height="186" fill="rgba(241, 245, 249, 0.3)" rx="8" className="opacity-0 group-hover:opacity-100 transition-opacity" />

                    {/* Income bar (emerald green) */}
                    <rect
                      x={columnX - 9}
                      y={200 - incHeight}
                      width="8"
                      height={incHeight}
                      fill="#10B981"
                      rx="2.5"
                      className="group-hover:opacity-90 transition-opacity duration-200"
                    />

                    {/* Expense bar (rose red) */}
                    <rect
                      x={columnX + 1}
                      y={200 - expHeight}
                      width="8"
                      height={expHeight}
                      fill="#EF4444"
                      rx="2.5"
                      className="group-hover:opacity-90 transition-opacity duration-200"
                    />

                    {/* X Ticks labelling */}
                    <text
                      x={columnX}
                      y="218"
                      textAnchor="middle"
                      className="text-[9px] font-sans fill-slate-500 font-semibold group-hover:fill-slate-900 transition-colors"
                    >
                      {d.label}
                    </text>

                    {/* Tooltip prompt text overlay on hover */}
                    <g className="opacity-0 group-hover:opacity-100 select-none pointer-events-none transition-opacity duration-150">
                      <rect x={columnX - 35} y={Math.min(200 - Math.max(incHeight, expHeight) - 22, 110)} width="78" height="28" fill="#1E293B" rx="5" />
                      <text x={columnX} y={Math.min(200 - Math.max(incHeight, expHeight) - 13, 119)} textAnchor="middle" className="text-[7.5px] font-mono fill-emerald-400 font-bold">
                        +{d.income} €
                      </text>
                      <text x={columnX} y={Math.min(200 - Math.max(incHeight, expHeight) - 4, 128)} textAnchor="middle" className="text-[7.5px] font-mono fill-red-400 font-bold">
                        -{d.expenses} €
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Custom chart annotations */}
            <div className="flex gap-4 items-center justify-center mt-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Income</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span>Expenses</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
