"use client";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast, useToast } from "@/components/ui/toast";
import { formatCurrency, getMonthName } from "@/lib/utils";

interface Category { id: string; name: string; color: string }
interface Budget {
  id: string; amount: number; spent: number;
  category: Category; month: number; year: number;
}

function BudgetBar({ spent, amount, color }: { spent: number; amount: number; color: string }) {
  const pct = amount > 0 ? Math.min(100, Math.round((spent / amount) * 100)) : 0;
  const over = spent > amount;
  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs mb-1.5">
        <span style={{ color: "#8888aa" }}>
          Gasto: <span className="font-bold" style={{ color: over ? "#f87171" : "#f0f0f5" }}>{formatCurrency(spent)}</span>
        </span>
        <span style={{ color: over ? "#f87171" : "#8888aa" }}>
          {over ? `+${formatCurrency(spent - amount)} acima` : `${formatCurrency(amount - spent)} restante`}
        </span>
      </div>
      <div className="w-full h-2 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
        <div
          className="h-2 rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: over
              ? "#f87171"
              : pct > 80
              ? "linear-gradient(90deg, #f97316, #f87171)"
              : `linear-gradient(90deg, ${color}, ${color}cc)`,
          }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs" style={{ color: "#55556a" }}>{pct}% usado</span>
        <span className="text-xs" style={{ color: "#55556a" }}>Meta: {formatCurrency(amount)}</span>
      </div>
    </div>
  );
}

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [form, setForm] = useState({ categoryId: "", amount: "" });

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/budgets?month=${month}&year=${year}`);
    const data = await res.json();
    setBudgets(data.budgets || []);
    setCategories(data.categories || []);
    setLoading(false);
  }, [month, year]);

  useEffect(() => { fetchBudgets(); }, [fetchBudgets]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (editingBudget) {
      const res = await fetch(`/api/budgets/${editingBudget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(form.amount) }),
      });
      if (res.ok) { closeModal(); fetchBudgets(); showToast("Orçamento atualizado!", "success"); }
      else showToast("Erro ao atualizar", "error");
    } else {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: form.categoryId, amount: parseFloat(form.amount), month, year }),
      });
      if (res.ok) { closeModal(); fetchBudgets(); showToast("Orçamento salvo!", "success"); }
      else showToast("Erro ao salvar", "error");
    }
  }

  function openEdit(budget: Budget) {
    setEditingBudget(budget);
    setForm({ categoryId: budget.category.id, amount: String(budget.amount) });
    setIsOpen(true);
  }

  function closeModal() {
    setIsOpen(false);
    setEditingBudget(null);
    setForm({ categoryId: "", amount: "" });
  }

  async function copyFromPrevMonth() {
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const res = await fetch(`/api/budgets?month=${prevMonth}&year=${prevYear}`);
    const data = await res.json();
    const prevBudgets: Budget[] = data.budgets || [];
    if (prevBudgets.length === 0) { showToast("Sem orçamentos no mês anterior", "error"); return; }
    let count = 0;
    for (const b of prevBudgets) {
      if (budgetedIds.has(b.category.id)) continue;
      const r = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: b.category.id, amount: b.amount, month, year }),
      });
      if (r.ok) count++;
    }
    fetchBudgets();
    showToast(`${count} orçamento${count !== 1 ? "s" : ""} copiado${count !== 1 ? "s" : ""}!`, "success");
  }

  async function handleDelete(id: string) {
    if (!confirm("Remover este orçamento?")) return;
    await fetch(`/api/budgets/${id}`, { method: "DELETE" });
    fetchBudgets();
    showToast("Orçamento removido", "success");
  }

  // Categories that don't have a budget yet this month
  const budgetedIds = new Set(budgets.map((b) => b.category.id));
  const availableCategories = categories.filter((c) => !budgetedIds.has(c.id));

  const totalBudgeted = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const overBudget = budgets.filter((b) => b.spent > b.amount);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#eab308" }}>Controle</p>
          <h1 className="text-2xl font-black text-white">Orçamento</h1>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>Defina limites por categoria</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="input-dark text-xs rounded-lg px-2.5 py-1.5">
            {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input-dark text-xs rounded-lg px-2.5 py-1.5">
            {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <Button variant="ghost" onClick={copyFromPrevMonth} disabled={availableCategories.length === 0}>
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
            </svg>
            Copiar anterior
          </Button>
          <Button onClick={() => { setEditingBudget(null); setForm({ categoryId: "", amount: "" }); setIsOpen(true); }} disabled={availableCategories.length === 0}>
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Novo orçamento
          </Button>
        </div>
      </div>

      {/* Summary row */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total orçado", value: formatCurrency(totalBudgeted), color: "#a78bfa", border: "rgba(167,139,250,0.2)" },
            { label: "Total gasto", value: formatCurrency(totalSpent), color: totalSpent > totalBudgeted ? "#f87171" : "#22d3a0", border: totalSpent > totalBudgeted ? "rgba(248,113,113,0.2)" : "rgba(34,211,160,0.2)" },
            { label: "Categorias no limite", value: `${overBudget.length} de ${budgets.length}`, color: overBudget.length > 0 ? "#f87171" : "#22d3a0", border: overBudget.length > 0 ? "rgba(248,113,113,0.2)" : "rgba(34,211,160,0.2)" },
          ].map((item) => (
            <div key={item.label} className="glass rounded-2xl p-5" style={{ borderColor: item.border }}>
              <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "#8888aa" }}>{item.label}</p>
              <p className="text-2xl font-black" style={{ color: item.color }}>{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Budget list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
        </div>
      ) : budgets.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: "linear-gradient(135deg, rgba(234,179,8,0.2), rgba(249,115,22,0.1))" }}>
            <svg className="w-8 h-8" style={{ color: "#eab308" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Sem orçamentos para este mês</h3>
          <p className="text-sm mb-5" style={{ color: "#55556a" }}>
            {categories.length === 0
              ? "Crie categorias de despesa primeiro para definir orçamentos."
              : "Defina limites de gasto por categoria e acompanhe em tempo real."}
          </p>
          {categories.length > 0 && <Button onClick={() => setIsOpen(true)}>Criar primeiro orçamento</Button>}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {budgets.map((budget) => {
            const over = budget.spent > budget.amount;
            return (
              <div
                key={budget.id}
                className="glass rounded-2xl p-5 relative overflow-hidden"
                style={{ border: `1px solid ${over ? "rgba(248,113,113,0.25)" : budget.category.color + "20"}` }}
              >
                {over && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                    Excedido
                  </div>
                )}
                <div className="flex items-center gap-3 mb-1 pr-20">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-black flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${budget.category.color}, ${budget.category.color}99)` }}>
                    {budget.category.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{budget.category.name}</p>
                  </div>
                </div>
                <BudgetBar spent={budget.spent} amount={budget.amount} color={budget.category.color} />
                <div className="absolute bottom-3 right-3 flex gap-1">
                  <button
                    onClick={() => openEdit(budget)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                    style={{ color: "#55556a" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")}
                    onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(budget.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                    style={{ color: "#55556a" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
                    onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isOpen} onClose={closeModal} title={editingBudget ? `Editar — ${editingBudget.category.name}` : "Novo Orçamento"}>
        <form onSubmit={handleCreate} className="space-y-4">
          {!editingBudget && (
            <Select
              label="Categoria de despesa"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              required
            >
              <option value="">Selecione uma categoria...</option>
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </Select>
          )}
          <Input
            label={`Limite para ${getMonthName(month)} ${year} (R$)`}
            type="number" step="0.01" min="1" placeholder="Ex: 800,00"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={closeModal}>Cancelar</Button>
            <Button type="submit" className="flex-1" style={{ background: "linear-gradient(135deg, #eab308, #f97316)" }}>
              {editingBudget ? "Atualizar" : "Salvar orçamento"}
            </Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
