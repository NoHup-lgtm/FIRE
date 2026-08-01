"use client";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Toast, useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Goal {
  id: string; name: string; targetAmount: number; currentAmount: number;
  deadline?: string | null; color: string; completed: boolean;
}

const COLORS = ["#7c3aed", "#8b5cf6", "#ec4899", "#f97316", "#ef4444", "#eab308", "#22c55e", "#22d3a0", "#14b8a6", "#06b6d4", "#3b82f6"];

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [depositModal, setDepositModal] = useState<Goal | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const { toast, showToast, hideToast } = useToast();

  const [form, setForm] = useState({ name: "", targetAmount: "", deadline: "", color: "#7c3aed" });

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/goals");
    setGoals(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, targetAmount: parseFloat(form.targetAmount), deadline: form.deadline || null }),
    });
    if (res.ok) {
      setIsOpen(false);
      setForm({ name: "", targetAmount: "", deadline: "", color: "#7c3aed" });
      fetchGoals();
      showToast("Meta criada!", "success");
    }
  }

  async function handleDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!depositModal) return;
    const newAmount = depositModal.currentAmount + parseFloat(depositAmount);
    const completed = newAmount >= depositModal.targetAmount;
    const res = await fetch(`/api/goals/${depositModal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentAmount: newAmount, completed }),
    });
    if (res.ok) {
      setDepositModal(null);
      setDepositAmount("");
      fetchGoals();
      showToast(completed ? "Meta concluída!" : "Depósito registrado!", "success");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Excluir esta meta?")) return;
    await fetch(`/api/goals/${id}`, { method: "DELETE" });
    fetchGoals();
    showToast("Meta excluída", "success");
  }

  const activeGoals = goals.filter((g) => !g.completed);
  const completedGoals = goals.filter((g) => g.completed);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#22d3a0" }}>Economia</p>
          <h1 className="text-2xl font-black text-white">Metas</h1>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>{activeGoals.length} metas ativas</p>
        </div>
        <Button onClick={() => setIsOpen(true)}>
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova meta
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
        </div>
      ) : goals.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(249,115,22,0.1))" }}>
            <svg className="w-8 h-8" style={{ color: "#a78bfa" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
              <circle cx="12" cy="12" r="6" strokeWidth={1.5} />
              <circle cx="12" cy="12" r="2" strokeWidth={1.5} />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Nenhuma meta ainda</h3>
          <p className="text-sm mb-5" style={{ color: "#55556a" }}>Crie sua primeira meta e comece a juntar dinheiro de verdade</p>
          <Button onClick={() => setIsOpen(true)}>Criar primeira meta</Button>
        </div>
      ) : (
        <>
          {activeGoals.length > 0 && (
            <div className="grid grid-cols-3 gap-4">
              {activeGoals.map((goal) => {
                const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                const remaining = goal.targetAmount - goal.currentAmount;
                return (
                  <div
                    key={goal.id}
                    className="glass rounded-2xl p-5 relative overflow-hidden"
                    style={{ border: `1px solid ${goal.color}25` }}
                  >
                    {/* Color glow top */}
                    <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full opacity-10 blur-2xl" style={{ background: goal.color }} />

                    <div className="flex items-start justify-between mb-4 relative">
                      <div>
                        <p className="font-bold text-white">{goal.name}</p>
                        {goal.deadline && (
                          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>Prazo: {formatDate(goal.deadline)}</p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDelete(goal.id)}
                        className="text-xs transition-colors p-1"
                        style={{ color: "#55556a" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
                        onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-xl font-black text-white">{formatCurrency(goal.currentAmount)}</p>
                          <p className="text-xs" style={{ color: "#55556a" }}>de {formatCurrency(goal.targetAmount)}</p>
                        </div>
                        <span className="text-lg font-black" style={{ color: goal.color }}>{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
                        <div className="progress-fill h-2" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs mt-1.5" style={{ color: "#55556a" }}>
                        Falta {formatCurrency(remaining)}
                      </p>
                    </div>

                    <button
                      onClick={() => setDepositModal(goal)}
                      className="w-full py-2 rounded-xl text-sm font-bold transition-all"
                      style={{ background: goal.color + "22", color: goal.color, border: `1px solid ${goal.color}40` }}
                      onMouseEnter={e => (e.currentTarget.style.background = goal.color + "33")}
                      onMouseLeave={e => (e.currentTarget.style.background = goal.color + "22")}
                    >
                      + Depositar
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {completedGoals.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#22d3a0" }}>Concluídas</p>
              <div className="grid grid-cols-3 gap-3">
                {completedGoals.map((goal) => (
                  <div key={goal.id} className="glass rounded-xl p-4 flex items-center gap-3" style={{ opacity: 0.7 }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: goal.color + "22" }}>
                      <svg className="w-4 h-4" style={{ color: "#22d3a0" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{goal.name}</p>
                      <p className="text-xs" style={{ color: "#22d3a0" }}>{formatCurrency(goal.targetAmount)} ✓</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Nova Meta de Economia">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Nome da meta" placeholder="Ex: Reserva de emergência, Viagem..."
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Valor alvo (R$)" type="number" step="0.01" min="1" placeholder="Ex: 5000,00"
            value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} required />
          <Input label="Prazo (opcional)" type="date" value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#8888aa" }}>Cor</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                  className="w-7 h-7 rounded-full transition-transform"
                  style={{ backgroundColor: c, transform: form.color === c ? "scale(1.25)" : "scale(1)", outline: form.color === c ? `2px solid ${c}` : "none", outlineOffset: 2 }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setIsOpen(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Criar meta</Button>
          </div>
        </form>
      </Modal>

      {/* Deposit Modal */}
      {depositModal && (
        <Modal isOpen={!!depositModal} onClose={() => setDepositModal(null)} title={`Depositar — ${depositModal.name}`}>
          <div className="mb-5 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${depositModal.color}30` }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "#8888aa" }}>Saldo atual</p>
            <p className="text-2xl font-black text-white">{formatCurrency(depositModal.currentAmount)}</p>
            <div className="w-full h-1.5 rounded-full mt-3" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="progress-fill h-1.5"
                style={{ width: `${Math.min(100, Math.round((depositModal.currentAmount / depositModal.targetAmount) * 100))}%` }} />
            </div>
          </div>
          <form onSubmit={handleDeposit} className="space-y-4">
            <Input label="Valor do depósito (R$)" type="number" step="0.01" min="0.01" placeholder="0,00"
              value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required />
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setDepositModal(null)}>Cancelar</Button>
              <Button type="submit" className="flex-1" style={{ background: `linear-gradient(135deg, ${depositModal.color}, #f97316)` }}>
                Confirmar
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
