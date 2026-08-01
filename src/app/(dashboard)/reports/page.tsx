"use client";
import { useState, useEffect, useCallback } from "react";
import { formatCurrency, getMonthName } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

interface ReportsData {
  totalIncome: number; totalExpense: number; balance: number;
  expenseByCategory: { name: string; amount: number; color: string }[];
  trendData: { month: string; income: number; expense: number }[];
  prevIncome: number; prevExpense: number;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#1e1e2a", border: "1px solid rgba(255,255,255,0.1)", color: "#f0f0f5" }}>
      <p className="font-semibold mb-1.5" style={{ color: "#8888aa" }}>{label}</p>
      {payload.map((p) => <p key={p.name} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>)}
    </div>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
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

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#ec4899" }}>Análise</p>
          <h1 className="text-2xl font-black text-white">Relatórios</h1>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="input-dark text-xs rounded-lg px-2.5 py-1.5">
            {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input-dark text-xs rounded-lg px-2.5 py-1.5">
            {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Summary */}
      {(() => {
        const incomeVar = data.prevIncome > 0 ? ((data.totalIncome - data.prevIncome) / data.prevIncome) * 100 : null;
        const expenseVar = data.prevExpense > 0 ? ((data.totalExpense - data.prevExpense) / data.prevExpense) * 100 : null;
        const items = [
          { label: "Total Receitas", value: data.totalIncome, color: "#22d3a0", border: "rgba(34,211,160,0.2)", variation: incomeVar, varGood: (v: number) => v >= 0 },
          { label: "Total Despesas", value: data.totalExpense, color: "#f87171", border: "rgba(248,113,113,0.2)", variation: expenseVar, varGood: (v: number) => v <= 0 },
          { label: "Saldo Líquido", value: data.balance, color: data.balance >= 0 ? "#a78bfa" : "#f87171", border: "rgba(167,139,250,0.2)", variation: null, varGood: null },
        ];
        return (
          <div className="grid grid-cols-3 gap-4">
            {items.map((item) => (
              <div key={item.label} className="glass rounded-2xl p-5" style={{ borderColor: item.border }}>
                <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#8888aa" }}>{item.label}</p>
                <p className="text-2xl font-black" style={{ color: item.color }}>{formatCurrency(item.value)}</p>
                {item.variation !== null && item.varGood !== null && (
                  <p className="text-xs mt-1 font-semibold" style={{ color: item.varGood(item.variation) ? "#22d3a0" : "#f87171" }}>
                    {item.variation >= 0 ? "+" : ""}{item.variation.toFixed(1)}% vs mês anterior
                  </p>
                )}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Bar Chart */}
      <div className="glass rounded-2xl p-5">
        <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>
          Receitas vs Despesas — Últimos 6 Meses
        </p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data.trendData} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#55556a" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#55556a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="income" name="Receitas" fill="#22d3a0" radius={[6, 6, 0, 0]} />
            <Bar dataKey="expense" name="Despesas" fill="#f87171" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Distribuição</p>
          {data.expenseByCategory.length === 0 ? (
            <div className="flex items-center justify-center h-[240px]">
              <p className="text-sm" style={{ color: "#55556a" }}>Sem dados no período</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={data.expenseByCategory} cx="50%" cy="50%" outerRadius={100} dataKey="amount" nameKey="name"
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  {data.expenseByCategory.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ background: "#1e1e2a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#f0f0f5" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Detalhamento</p>
          {data.expenseByCategory.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "#55556a" }}>Sem despesas no período</p>
          ) : (
            <div className="space-y-3">
              {data.expenseByCategory.sort((a, b) => b.amount - a.amount).map((cat) => {
                const pct = data.totalExpense > 0 ? Math.round((cat.amount / data.totalExpense) * 100) : 0;
                return (
                  <div key={cat.name}>
                    <div className="flex justify-between items-center mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-sm text-white font-medium">{cat.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-white">{formatCurrency(cat.amount)}</span>
                        <span className="text-xs ml-2" style={{ color: "#55556a" }}>{pct}%</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
                      <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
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
