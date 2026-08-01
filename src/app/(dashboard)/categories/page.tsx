"use client";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Toast, useToast } from "@/components/ui/toast";

interface Category { id: string; name: string; color: string; icon: string; type: string }
const COLORS = ["#7c3aed","#8b5cf6","#ec4899","#ef4444","#f97316","#eab308","#22c55e","#22d3a0","#14b8a6","#06b6d4","#3b82f6","#64748b"];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const { toast, showToast, hideToast } = useToast();
  const [form, setForm] = useState({ name: "", color: "#7c3aed", icon: "tag", type: "expense" });

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setCategories(await fetch("/api/categories").then((r) => r.json()));
    setLoading(false);
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setIsOpen(false);
      setForm({ name: "", color: "#7c3aed", icon: "tag", type: "expense" });
      fetchCategories();
      showToast("Categoria criada!", "success");
    }
  }

  const income = categories.filter((c) => c.type === "income");
  const expense = categories.filter((c) => c.type === "expense");

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#a78bfa" }}>Organização</p>
          <h1 className="text-2xl font-black text-white">Categorias</h1>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>{categories.length} categorias</p>
        </div>
        <Button onClick={() => setIsOpen(true)}>
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova categoria
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {[
            { title: "Receitas", items: income, color: "#22d3a0", border: "rgba(34,211,160,0.15)" },
            { title: "Despesas", items: expense, color: "#f87171", border: "rgba(248,113,113,0.15)" },
          ].map((section) => (
            <div key={section.title} className="glass rounded-2xl p-5" style={{ borderColor: section.border }}>
              <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: section.color }} />
                  <h2 className="font-bold text-white text-sm">{section.title}</h2>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: section.color + "15", color: section.color }}>
                  {section.items.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {section.items.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: "#55556a" }}>Nenhuma categoria</p>
                ) : section.items.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl glass-hover"
                    style={{ background: "rgba(255,255,255,0.02)" }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                      style={{ background: `linear-gradient(135deg, ${cat.color}, ${cat.color}99)` }}
                    >
                      {cat.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-white">{cat.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Nova Categoria">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex rounded-xl p-1 gap-1" style={{ background: "rgba(255,255,255,0.04)" }}>
            {["expense", "income"].map((t) => (
              <button key={t} type="button" onClick={() => setForm({ ...form, type: t })}
                className="flex-1 py-2 text-sm rounded-lg font-semibold transition-all"
                style={form.type === t
                  ? { background: t === "expense" ? "rgba(248,113,113,0.2)" : "rgba(34,211,160,0.2)", color: t === "expense" ? "#f87171" : "#22d3a0" }
                  : { color: "#55556a" }}>
                {t === "expense" ? "Despesa" : "Receita"}
              </button>
            ))}
          </div>
          <Input label="Nome" placeholder="Ex: Alimentação, Salário..." value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#8888aa" }}>Cor</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                  className="w-7 h-7 rounded-full transition-transform"
                  style={{ backgroundColor: c, transform: form.color === c ? "scale(1.25)" : "scale(1)", outline: form.color === c ? `2px solid ${c}` : "none", outlineOffset: 2 }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setIsOpen(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Criar</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
