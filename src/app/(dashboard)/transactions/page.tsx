"use client";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast, useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate, formatDateInput, getMonthName } from "@/lib/utils";

interface Category { id: string; name: string; color: string; type: string }
interface Transaction {
  id: string; description: string; amount: number; type: string; date: string;
  category?: Category | null; notes?: string;
}

const EMPTY_FORM = {
  description: "", amount: "", type: "expense",
  date: formatDateInput(new Date()), categoryId: "", notes: "",
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");
  const { toast, showToast, hideToast } = useToast();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ month: String(month), year: String(year) });
    if (filterType) params.set("type", filterType);
    const res = await fetch(`/api/transactions?${params}`);
    const data = await res.json();
    setTransactions(data.transactions || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [month, year, filterType]);

  useEffect(() => {
    fetchTransactions();
    fetch("/api/categories").then((r) => r.json()).then(setCategories);
  }, [fetchTransactions]);

  // open edit modal
  function openEdit(tx: Transaction) {
    setEditingTx(tx);
    setForm({
      description: tx.description,
      amount: String(tx.amount),
      type: tx.type,
      date: formatDateInput(tx.date),
      categoryId: tx.category?.id || "",
      notes: tx.notes || "",
    });
    setIsOpen(true);
  }

  function openNew() {
    setEditingTx(null);
    setForm(EMPTY_FORM);
    setIsOpen(true);
  }

  function closeModal() {
    setIsOpen(false);
    setEditingTx(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...form, amount: parseFloat(form.amount), categoryId: form.categoryId || null };

    if (editingTx) {
      const res = await fetch(`/api/transactions/${editingTx.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) { closeModal(); fetchTransactions(); showToast("Transação atualizada!", "success"); }
      else showToast("Erro ao atualizar", "error");
    } else {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) { closeModal(); fetchTransactions(); showToast("Transação adicionada!", "success"); }
      else showToast("Erro ao salvar transação", "error");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Excluir esta transação?")) return;
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) { fetchTransactions(); showToast("Transação excluída", "success"); }
  }

  const filteredCategories = categories.filter((c) => c.type === form.type);

  // Client-side search filter
  const visible = search.trim()
    ? transactions.filter((tx) =>
        tx.description.toLowerCase().includes(search.toLowerCase()) ||
        tx.category?.name.toLowerCase().includes(search.toLowerCase())
      )
    : transactions;

  const select = (value: string, onChange: (v: string) => void, opts: { label: string; value: string }[]) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input-dark text-xs rounded-lg px-2.5 py-1.5">
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#f97316" }}>Finanças</p>
          <h1 className="text-2xl font-black text-white">Transações</h1>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>
            {search.trim() ? `${visible.length} de ${total} resultados` : `${total} lançamentos encontrados`}
          </p>
        </div>
        <Button onClick={openNew}>
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova transação
        </Button>
      </div>

      {/* Filters + Search */}
      <div className="flex items-center gap-2 flex-wrap">
        {select(String(month), (v) => setMonth(parseInt(v)),
          Array.from({ length: 12 }, (_, i) => ({ label: getMonthName(i + 1), value: String(i + 1) })))}
        {select(String(year), (v) => setYear(parseInt(v)),
          [2023, 2024, 2025, 2026].map((y) => ({ label: String(y), value: String(y) })))}
        {select(filterType, setFilterType, [
          { label: "Todos os tipos", value: "" },
          { label: "Receitas", value: "income" },
          { label: "Despesas", value: "expense" },
        ])}
        {/* Search */}
        <div className="relative ml-auto">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: "#55556a" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Buscar descrição ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-dark text-xs rounded-lg pl-8 pr-3 py-1.5 w-60"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2" style={{ color: "#55556a" }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="glass rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(124,58,237,0.1)" }}>
              <svg className="w-7 h-7" style={{ color: "#7c3aed" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="font-semibold text-white mb-1">
              {search.trim() ? "Nenhum resultado para a busca" : "Nenhuma transação"}
            </p>
            <p className="text-sm mb-4" style={{ color: "#55556a" }}>
              {search.trim() ? `Tente outro termo` : "Ainda não há lançamentos neste período"}
            </p>
            {!search.trim() && <Button size="sm" onClick={openNew}>Adicionar primeira</Button>}
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#55556a", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <span>Descrição</span>
              <span>Categoria</span>
              <span>Data</span>
              <span className="text-right">Valor</span>
              <span />
            </div>
            {visible.map((tx) => (
              <div
                key={tx.id}
                className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5 transition-colors"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                    style={{ background: tx.category?.color || "#64748b" }}
                  >
                    {tx.description.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-white truncate block">{tx.description}</span>
                    {tx.notes && <span className="text-xs block truncate" style={{ color: "#55556a" }}>{tx.notes}</span>}
                  </div>
                </div>
                <div>
                  {tx.category ? (
                    <span className="text-xs px-2 py-1 rounded-lg font-medium"
                      style={{ background: tx.category.color + "22", color: tx.category.color }}>
                      {tx.category.name}
                    </span>
                  ) : (
                    <span className="text-xs" style={{ color: "#55556a" }}>—</span>
                  )}
                </div>
                <span className="text-sm" style={{ color: "#8888aa" }}>{formatDate(tx.date)}</span>
                <div className="text-right">
                  <span className="text-sm font-bold" style={{ color: tx.type === "income" ? "#22d3a0" : "#f87171" }}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </span>
                </div>
                {/* Edit + Delete */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(tx)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                    style={{ color: "#55556a" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")}
                    onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}
                    title="Editar"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(tx.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                    style={{ color: "#55556a" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
                    onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}
                    title="Excluir"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal criar / editar */}
      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title={editingTx ? "Editar Transação" : "Nova Transação"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex rounded-xl p-1 gap-1" style={{ background: "rgba(255,255,255,0.04)" }}>
            {["expense", "income"].map((t) => (
              <button key={t} type="button"
                onClick={() => setForm({ ...form, type: t, categoryId: "" })}
                className="flex-1 py-2 text-sm rounded-lg font-semibold transition-all"
                style={form.type === t
                  ? { background: t === "expense" ? "rgba(248,113,113,0.2)" : "rgba(34,211,160,0.2)", color: t === "expense" ? "#f87171" : "#22d3a0" }
                  : { color: "#55556a" }}>
                {t === "expense" ? "Despesa" : "Receita"}
              </button>
            ))}
          </div>

          <Input label="Descrição" placeholder="Ex: Supermercado, Salário..."
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />

          <div className="grid grid-cols-2 gap-3">
            <Input label="Valor (R$)" type="number" step="0.01" min="0.01" placeholder="0,00"
              value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            <Input label="Data" type="date" value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>

          <Select label="Categoria" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
            <option value="">Sem categoria</option>
            {filteredCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </Select>

          <Input label="Observações (opcional)" placeholder="Nota sobre a transação..."
            value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={closeModal}>Cancelar</Button>
            <Button type="submit" className="flex-1"
              style={form.type === "income" ? { background: "linear-gradient(135deg, #10b981, #22d3a0)" } : {}}>
              {editingTx ? "Salvar alterações" : "Salvar transação"}
            </Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
