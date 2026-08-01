"use client";
import { useState, useEffect, useCallback } from "react";
import { formatCurrency, formatDate, getMonthName } from "@/lib/utils";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

interface DashboardData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  expenseByCategory: { name: string; amount: number; color: string }[];
  recentTransactions: {
    id: string; description: string; amount: number; type: string; date: string;
    category?: { name: string; color: string } | null;
  }[];
  goals: { id: string; name: string; targetAmount: number; currentAmount: number; color: string }[];
  trendData: { month: string; income: number; expense: number }[];
  score: number;
  scoreLabel: string;
  scoreColor: string;
  scoreBreakdown: { economy: number; budget: number; goals: number; activity: number };
}

const STAT_CARDS = [
  {
    key: "balance",
    label: "Saldo do mês",
    accent: "linear-gradient(135deg, #7c3aed, #f97316)",
    border: "rgba(124,58,237,0.3)",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: "totalIncome",
    label: "Receitas",
    accent: "rgba(34,211,160,0.8)",
    border: "rgba(34,211,160,0.2)",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
      </svg>
    ),
  },
  {
    key: "totalExpense",
    label: "Despesas",
    accent: "rgba(248,113,113,0.8)",
    border: "rgba(248,113,113,0.2)",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
      </svg>
    ),
  },
  {
    key: "savingsRate",
    label: "Taxa de economia",
    accent: "rgba(167,139,250,0.8)",
    border: "rgba(167,139,250,0.2)",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
  },
];

// Custom tooltip for recharts
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#1e1e2a", border: "1px solid rgba(255,255,255,0.1)", color: "#f0f0f5" }}>
      <p className="font-semibold mb-1.5" style={{ color: "#8888aa" }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const fetchData = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/dashboard?month=${month}&year=${year}`);
    setData(await res.json());
    setLoading(false);
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
      </div>
    );
  }

  if (!data) return null;

  const savingsRate = data.totalIncome > 0
    ? Math.round(((data.totalIncome - data.totalExpense) / data.totalIncome) * 100)
    : 0;

  const statValues: Record<string, string> = {
    balance: formatCurrency(data.balance),
    totalIncome: formatCurrency(data.totalIncome),
    totalExpense: formatCurrency(data.totalExpense),
    savingsRate: `${savingsRate}%`,
  };

  const monthSelect = (
    <select
      value={month}
      onChange={(e) => setMonth(parseInt(e.target.value))}
      className="input-dark text-xs rounded-lg px-2.5 py-1.5"
    >
      {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>)}
    </select>
  );
  const yearSelect = (
    <select
      value={year}
      onChange={(e) => setYear(parseInt(e.target.value))}
      className="input-dark text-xs rounded-lg px-2.5 py-1.5"
    >
      {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
    </select>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#7c3aed" }}>Visão geral</p>
          <h1 className="text-2xl font-black text-white">Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          {monthSelect}
          {yearSelect}
        </div>
      </div>

      {/* Stat Cards + Score */}
      <div className="grid grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => (
          <div
            key={card.key}
            className="rounded-2xl p-5 relative overflow-hidden"
            style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${card.border}` }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8888aa" }}>
                {card.label}
              </span>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white" style={{ background: card.accent }}>
                {card.icon}
              </div>
            </div>
            <p className="text-2xl font-black text-white">{statValues[card.key]}</p>
            <div className="absolute top-0 left-0 right-0 h-0.5 rounded-full" style={{ background: card.accent }} />
          </div>
        ))}
      </div>

      {/* Score Financeiro */}
      <div
        className="rounded-2xl p-5 relative overflow-hidden"
        style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${data.scoreColor}25` }}
      >
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-10 blur-3xl" style={{ background: data.scoreColor }} />
        <div className="flex items-center justify-between relative">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#8888aa" }}>Score Financeiro</p>
            <div className="flex items-end gap-3">
              <span className="text-5xl font-black" style={{ color: data.scoreColor }}>{data.score}</span>
              <div className="mb-1.5">
                <span className="text-sm font-bold" style={{ color: data.scoreColor }}>{data.scoreLabel}</span>
                <p className="text-xs" style={{ color: "#55556a" }}>de 100 pontos este mês</p>
              </div>
            </div>
          </div>
          {/* Score breakdown */}
          <div className="flex items-center gap-6 text-right">
            {[
              { label: "Economia", max: 40, value: data.scoreBreakdown.economy },
              { label: "Orçamento", max: 30, value: data.scoreBreakdown.budget },
              { label: "Metas", max: 20, value: data.scoreBreakdown.goals },
              { label: "Atividade", max: 10, value: data.scoreBreakdown.activity },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs font-semibold" style={{ color: "#8888aa" }}>{item.label}</p>
                <p className="text-base font-black" style={{ color: data.scoreColor }}>
                  {item.value}<span className="text-xs font-medium" style={{ color: "#55556a" }}>/{item.max}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-4 w-full h-2 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
          <div
            className="h-2 rounded-full transition-all duration-700"
            style={{ width: `${data.score}%`, background: `linear-gradient(90deg, ${data.scoreColor}88, ${data.scoreColor})` }}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 glass rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>
            Fluxo dos Últimos 6 Meses
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#55556a" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#55556a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="income" stroke="#22d3a0" strokeWidth={2} dot={false} name="Receitas" />
              <Line type="monotone" dataKey="expense" stroke="#f87171" strokeWidth={2} dot={false} name="Despesas" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>
            Gastos por Categoria
          </p>
          {data.expenseByCategory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[220px] gap-2">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(124,58,237,0.1)" }}>
                <svg className="w-5 h-5" style={{ color: "#7c3aed" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10" />
                </svg>
              </div>
              <p className="text-xs" style={{ color: "#55556a" }}>Sem despesas</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.expenseByCategory} cx="50%" cy="45%" innerRadius={55} outerRadius={80} dataKey="amount" nameKey="name">
                  {data.expenseByCategory.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ background: "#1e1e2a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#f0f0f5" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Recent Transactions */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8888aa" }}>Últimas Transações</p>
            <a href="/transactions" className="text-xs font-semibold" style={{ color: "#a78bfa" }}>Ver todas →</a>
          </div>
          {data.recentTransactions.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: "#55556a" }}>Nenhuma transação</p>
          ) : (
            <div className="space-y-1">
              {data.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2.5 px-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)" }}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: tx.category?.color || "#64748b" }}>
                      {tx.description.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white truncate max-w-[130px]">{tx.description}</p>
                      <p className="text-xs" style={{ color: "#55556a" }}>{formatDate(tx.date)}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${tx.type === "income" ? "" : ""}`}
                    style={{ color: tx.type === "income" ? "#22d3a0" : "#f87171" }}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Goals */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8888aa" }}>Metas de Economia</p>
            <a href="/goals" className="text-xs font-semibold" style={{ color: "#a78bfa" }}>Ver todas →</a>
          </div>
          {data.goals.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: "#55556a" }}>Nenhuma meta criada</p>
          ) : (
            <div className="space-y-4">
              {data.goals.map((goal) => {
                const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                return (
                  <div key={goal.id}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-semibold text-white">{goal.name}</span>
                      <span className="text-xs font-bold" style={{ color: goal.color }}>{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
                      <div className="progress-fill h-1.5" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between mt-1.5">
                      <span className="text-xs" style={{ color: "#55556a" }}>{formatCurrency(goal.currentAmount)}</span>
                      <span className="text-xs" style={{ color: "#55556a" }}>{formatCurrency(goal.targetAmount)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
