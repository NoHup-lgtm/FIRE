"use client";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast, useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────
type Pillar = "renda-fixa" | "renda-variavel" | "protecao" | "internacional";

interface Investment {
  id: string; name: string; pillar: Pillar; type: string;
  amount: number; currentValue: number; institution?: string | null; notes?: string | null;
}

interface FireConfig {
  monthlyExpenses: number; withdrawalRate: number; expectedReturn: number;
  inflationRate: number; currentAge?: number | null; targetAge?: number | null;
}

interface PatrimonioData {
  investments: Investment[];
  totalInvested: number; totalCurrentValue: number; totalReturn: number;
  byPillar: { pillar: Pillar; total: number; count: number }[];
  fireConfig: FireConfig | null;
  fireNumber: number; fireProgress: number;
  yearsToFire: number | null; monthlyToFire: number | null;
}

// ─── Pillar config ─────────────────────────────────────────────────────────
const PILLAR_CONFIG: Record<Pillar, { label: string; color: string; description: string; ideal: number }> = {
  "renda-fixa": {
    label: "Renda Fixa",
    color: "#22d3a0",
    description: "Tesouro Direto, CDB, LCI, LCA, Debentures",
    ideal: 35,
  },
  "renda-variavel": {
    label: "Renda Variável",
    color: "#7c3aed",
    description: "Ações, FIIs, ETFs, BDRs",
    ideal: 35,
  },
  protecao: {
    label: "Proteção",
    color: "#f97316",
    description: "Ouro, Dólar, ativos de hedge",
    ideal: 15,
  },
  internacional: {
    label: "Internacional",
    color: "#3b82f6",
    description: "ETFs internacionais, BDRs, conta exterior",
    ideal: 15,
  },
};

const INVESTMENT_TYPES: Record<Pillar, string[]> = {
  "renda-fixa": ["Tesouro Selic", "Tesouro IPCA+", "Tesouro Prefixado", "CDB", "LCI", "LCA", "Debênture", "CRI/CRA", "Poupança", "Outro RF"],
  "renda-variavel": ["Ação", "FII", "ETF Nacional", "BDR", "Criptomoeda", "Outro RV"],
  protecao: ["Ouro", "Dólar (espécie)", "Conta USD", "Fundo Cambial", "Outro Proteção"],
  internacional: ["ETF Internacional", "BDR", "Ação Exterior", "Fundo Internacional", "Outro Intl"],
};

const EMPTY_FORM = {
  name: "", pillar: "renda-fixa" as Pillar, type: "",
  amount: "", currentValue: "", institution: "", notes: "",
};

const FIRE_DEFAULTS = {
  monthlyExpenses: "", withdrawalRate: "4", expectedReturn: "10",
  inflationRate: "4.5", currentAge: "", targetAge: "",
};

// ─── Componentes auxiliares ───────────────────────────────────────────────────
function PillarCard({
  pillar, total, count, totalPatrimonio,
}: {
  pillar: Pillar; total: number; count: number; totalPatrimonio: number;
}) {
  const cfg = PILLAR_CONFIG[pillar];
  const pct = totalPatrimonio > 0 ? (total / totalPatrimonio) * 100 : 0;
  const diff = pct - cfg.ideal;
  const status = Math.abs(diff) <= 5 ? "ok" : diff > 5 ? "over" : "under";

  return (
    <div
      className="glass rounded-2xl p-5 relative overflow-hidden"
      style={{ border: `1px solid ${cfg.color}25` }}
    >
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-10 blur-2xl" style={{ background: cfg.color }} />
      <div className="flex items-start justify-between mb-3 relative">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-0.5" style={{ color: cfg.color }}>
            {cfg.label}
          </p>
          <p className="text-xl font-black text-white">{formatCurrency(total)}</p>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>{count} ativo{count !== 1 ? "s" : ""}</p>
        </div>
        <div
          className="text-xs font-bold px-2 py-1 rounded-lg"
          style={{
            background: status === "ok" ? "rgba(34,211,160,0.12)" : status === "over" ? "rgba(248,113,113,0.12)" : "rgba(249,115,22,0.12)",
            color: status === "ok" ? "#22d3a0" : status === "over" ? "#f87171" : "#f97316",
          }}
        >
          {pct.toFixed(0)}% {status === "ok" ? "✓" : status === "over" ? "↑" : "↓"}
        </div>
      </div>
      <div className="w-full h-1.5 rounded-full mb-1" style={{ background: "rgba(255,255,255,0.07)" }}>
        <div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${Math.min(100, pct)}%`, background: cfg.color }} />
      </div>
      <div className="flex justify-between text-xs" style={{ color: "#55556a" }}>
        <span>Atual: {pct.toFixed(1)}%</span>
        <span>Ideal: {cfg.ideal}%</span>
      </div>
      <p className="text-xs mt-2" style={{ color: "#55556a" }}>{cfg.description}</p>
    </div>
  );
}

function FireGauge({ progress, score, label, color }: { progress: number; score: number; label: string; color: string }) {
  const r = 60;
  const circ = Math.PI * r; // half circumference for semicircle
  const offset = circ * (1 - progress / 100);

  return (
    <div className="flex flex-col items-center">
      <svg width="160" height="90" viewBox="0 0 160 90">
        {/* Track */}
        <path d="M 10 80 A 70 70 0 0 1 150 80" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="12" strokeLinecap="round" />
        {/* Progress */}
        <path
          d="M 10 80 A 70 70 0 0 1 150 80"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${circ}`}
          strokeDashoffset={`${offset}`}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
        />
      </svg>
      <div className="text-center -mt-4">
        <p className="text-3xl font-black" style={{ color }}>{progress.toFixed(1)}%</p>
        <p className="text-xs font-semibold" style={{ color }}>{label}</p>
      </div>
    </div>
  );
}

// ─── Página principal ──────────────────────────────────────────────────────────
export default function PatrimonioPage() {
  const [data, setData] = useState<PatrimonioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [invModal, setInvModal] = useState(false);
  const [fireModal, setFireModal] = useState(false);
  const [editingInv, setEditingInv] = useState<Investment | null>(null);
  const [invForm, setInvForm] = useState(EMPTY_FORM);
  const [fireForm, setFireForm] = useState(FIRE_DEFAULTS);
  const { toast, showToast, hideToast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patrimonio");
      if (res.ok) {
        setData(await res.json());
      } else {
        console.error("[patrimonio] API error", res.status, await res.text());
        setData(null);
      }
    } catch (e) {
      console.error("[patrimonio] fetch error", e);
      setData(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Sync fire form when data loads
  useEffect(() => {
    if (data?.fireConfig) {
      setFireForm({
        monthlyExpenses: String(data.fireConfig.monthlyExpenses),
        withdrawalRate: String(data.fireConfig.withdrawalRate),
        expectedReturn: String(data.fireConfig.expectedReturn),
        inflationRate: String(data.fireConfig.inflationRate),
        currentAge: String(data.fireConfig.currentAge ?? ""),
        targetAge: String(data.fireConfig.targetAge ?? ""),
      });
    }
  }, [data?.fireConfig]);

  function openNewInv() { setEditingInv(null); setInvForm(EMPTY_FORM); setInvModal(true); }
  function openEditInv(inv: Investment) {
    setEditingInv(inv);
    setInvForm({ name: inv.name, pillar: inv.pillar, type: inv.type, amount: String(inv.amount), currentValue: String(inv.currentValue), institution: inv.institution || "", notes: inv.notes || "" });
    setInvModal(true);
  }
  function closeInvModal() { setInvModal(false); setEditingInv(null); setInvForm(EMPTY_FORM); }

  async function handleInvSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...invForm, amount: parseFloat(invForm.amount), currentValue: parseFloat(invForm.currentValue) };

    if (editingInv) {
      const res = await fetch(`/api/investments/${editingInv.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { closeInvModal(); fetchData(); showToast("Investimento atualizado!", "success"); }
      else showToast("Erro ao atualizar", "error");
    } else {
      const res = await fetch("/api/investments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { closeInvModal(); fetchData(); showToast("Investimento adicionado!", "success"); }
      else showToast("Erro ao salvar", "error");
    }
  }

  async function handleDeleteInv(id: string) {
    if (!confirm("Remover este investimento?")) return;
    await fetch(`/api/investments/${id}`, { method: "DELETE" });
    fetchData();
    showToast("Investimento removido", "success");
  }

  async function handleFireSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      monthlyExpenses: parseFloat(fireForm.monthlyExpenses),
      withdrawalRate: parseFloat(fireForm.withdrawalRate),
      expectedReturn: parseFloat(fireForm.expectedReturn),
      inflationRate: parseFloat(fireForm.inflationRate),
      currentAge: fireForm.currentAge ? parseInt(fireForm.currentAge) : null,
      targetAge: fireForm.targetAge ? parseInt(fireForm.targetAge) : null,
    };
    const res = await fetch("/api/patrimonio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) { setFireModal(false); fetchData(); showToast("Configuração FIRE salva!", "success"); }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#7c3aed", borderTopColor: "transparent" }} />
      </div>
    );
  }

  if (!data || !data.investments) return (
    <div className="flex items-center justify-center h-64">
      <p className="text-sm" style={{ color: "#f87171" }}>Erro ao carregar dados. Verifique o console.</p>
    </div>
  );

  const { investments, totalInvested, totalCurrentValue, totalReturn, byPillar, fireNumber, fireProgress, yearsToFire, monthlyToFire, fireConfig } = data;
  const pieData = byPillar.filter((p) => p.total > 0).map((p) => ({ name: PILLAR_CONFIG[p.pillar].label, value: p.total, color: PILLAR_CONFIG[p.pillar].color }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#f97316" }}>
            🔥 FIRE
          </p>
          <h1 className="text-2xl font-black text-white">Patrimônio</h1>
          <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>{investments.length} investimentos cadastrados</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setFireModal(true)}>
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
            </svg>
            Config FIRE
          </Button>
          <Button onClick={openNewInv}>
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Novo investimento
          </Button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Patrimônio atual", value: formatCurrency(totalCurrentValue), color: "#a78bfa", border: "rgba(167,139,250,0.25)", accent: "linear-gradient(135deg, #7c3aed, #f97316)" },
          { label: "Total investido", value: formatCurrency(totalInvested), color: "#8888aa", border: "rgba(255,255,255,0.1)", accent: "" },
          {
            label: "Rentabilidade total",
            value: `${totalReturn >= 0 ? "+" : ""}${totalReturn.toFixed(2)}%`,
            color: totalReturn >= 0 ? "#22d3a0" : "#f87171",
            border: totalReturn >= 0 ? "rgba(34,211,160,0.2)" : "rgba(248,113,113,0.2)",
            accent: "",
          },
        ].map((c) => (
          <div key={c.label} className="glass rounded-2xl p-5 relative overflow-hidden" style={{ borderColor: c.border }}>
            {c.accent && <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: c.accent }} />}
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "#8888aa" }}>{c.label}</p>
            <p className="text-2xl font-black" style={{ color: c.color }}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* FIRE Section */}
      <div
        className="glass rounded-2xl p-6 relative overflow-hidden"
        style={{ border: "1px solid rgba(249,115,22,0.2)" }}
      >
        <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full opacity-10 blur-3xl" style={{ background: "#f97316" }} />
        <div className="flex items-start gap-6 relative">
          {/* Gauge */}
          <div className="flex-shrink-0">
            <FireGauge
              progress={fireProgress}
              score={fireProgress}
              label={fireProgress >= 100 ? "FIRE atingido! 🎉" : "do número FIRE"}
              color={fireProgress >= 100 ? "#22d3a0" : fireProgress >= 75 ? "#a78bfa" : fireProgress >= 50 ? "#f97316" : "#f87171"}
            />
          </div>

          {/* FIRE info */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-4">
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#f97316" }}>Número FIRE</p>
              {!fireConfig && (
                <button onClick={() => setFireModal(true)} className="text-xs px-2 py-0.5 rounded-lg font-semibold"
                  style={{ background: "rgba(249,115,22,0.15)", color: "#f97316" }}>
                  Configurar →
                </button>
              )}
            </div>

            {!fireConfig ? (
              <div>
                <p className="text-white font-semibold mb-1">Configure seus parâmetros FIRE</p>
                <p className="text-sm" style={{ color: "#55556a" }}>
                  Defina seu gasto mensal desejado e a taxa de retirada segura para calcular quanto você precisa acumular.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                <div>
                  <p className="text-xs" style={{ color: "#55556a" }}>Número FIRE</p>
                  <p className="text-lg font-black text-white">{formatCurrency(fireNumber)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#55556a" }}>Patrimônio atual</p>
                  <p className="text-lg font-black" style={{ color: "#a78bfa" }}>{formatCurrency(totalCurrentValue)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#55556a" }}>Falta acumular</p>
                  <p className="text-lg font-black" style={{ color: "#f87171" }}>
                    {formatCurrency(Math.max(0, fireNumber - totalCurrentValue))}
                  </p>
                </div>
                {yearsToFire !== null && (
                  <div>
                    <p className="text-xs" style={{ color: "#55556a" }}>Estimativa (sem aportes)</p>
                    <p className="text-lg font-black" style={{ color: "#22d3a0" }}>{yearsToFire} anos</p>
                  </div>
                )}
                {monthlyToFire !== null && monthlyToFire > 0 && (
                  <div className="col-span-2">
                    <p className="text-xs" style={{ color: "#55556a" }}>
                      Aporte mensal p/ se aposentar aos {fireConfig.targetAge} anos
                    </p>
                    <p className="text-lg font-black" style={{ color: "#f97316" }}>{formatCurrency(monthlyToFire)}/mês</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Fire config summary */}
          {fireConfig && (
            <div className="flex-shrink-0 text-right">
              <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#55556a" }}>Parâmetros</p>
              {[
                { label: "Gasto mensal", value: formatCurrency(fireConfig.monthlyExpenses) },
                { label: "Taxa retirada", value: `${fireConfig.withdrawalRate}%` },
                { label: "Retorno esperado", value: `${fireConfig.expectedReturn}%` },
                { label: "Inflação", value: `${fireConfig.inflationRate}%` },
              ].map((p) => (
                <div key={p.label} className="mb-1.5">
                  <p className="text-xs" style={{ color: "#55556a" }}>{p.label}</p>
                  <p className="text-sm font-bold text-white">{p.value}</p>
                </div>
              ))}
              <button onClick={() => setFireModal(true)} className="text-xs mt-2 font-semibold" style={{ color: "#a78bfa" }}>
                Editar →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4 Pilares */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#8888aa" }}>Os 4 Pilares</p>
            <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>Distribuição ideal: 35% RF · 35% RV · 15% Proteção · 15% Internacional</p>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {byPillar.map((p) => (
            <PillarCard key={p.pillar} {...p} totalPatrimonio={totalCurrentValue} />
          ))}
        </div>
      </div>

      {/* Distribuição visual + Lista */}
      <div className="grid grid-cols-3 gap-4">
        {/* Pie */}
        <div className="glass rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Distribuição</p>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-sm" style={{ color: "#55556a" }}>Sem investimentos</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" nameKey="name">
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ background: "#1e1e2a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#f0f0f5" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map((p) => (
                  <div key={p.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
                      <span className="text-xs text-white">{p.name}</span>
                    </div>
                    <span className="text-xs font-bold" style={{ color: p.color }}>
                      {totalCurrentValue > 0 ? ((p.value / totalCurrentValue) * 100).toFixed(0) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Lista de ativos */}
        <div className="col-span-2 glass rounded-2xl overflow-hidden">
          <div className="px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8888aa" }}>Carteira de Ativos</p>
          </div>
          {investments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm font-semibold text-white mb-1">Nenhum investimento cadastrado</p>
              <p className="text-xs mb-4" style={{ color: "#55556a" }}>Adicione seus ativos para começar a monitorar seu patrimônio</p>
              <Button size="sm" onClick={openNewInv}>Adicionar primeiro</Button>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "#55556a", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span>Ativo</span>
                <span>Pilar</span>
                <span className="text-right">Investido</span>
                <span className="text-right">Atual</span>
                <span />
              </div>
              {investments.map((inv) => {
                const ret = inv.amount > 0 ? ((inv.currentValue - inv.amount) / inv.amount) * 100 : 0;
                const cfg = PILLAR_CONFIG[inv.pillar];
                return (
                  <div key={inv.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 items-center px-5 py-3 transition-colors"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{inv.name}</p>
                      <p className="text-xs truncate" style={{ color: "#55556a" }}>{inv.type}{inv.institution ? ` · ${inv.institution}` : ""}</p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-lg font-semibold w-fit" style={{ background: cfg.color + "18", color: cfg.color }}>
                      {cfg.label}
                    </span>
                    <p className="text-sm text-right" style={{ color: "#8888aa" }}>{formatCurrency(inv.amount)}</p>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">{formatCurrency(inv.currentValue)}</p>
                      <p className="text-xs" style={{ color: ret >= 0 ? "#22d3a0" : "#f87171" }}>
                        {ret >= 0 ? "+" : ""}{ret.toFixed(1)}%
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEditInv(inv)} className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors" style={{ color: "#55556a" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")} onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button onClick={() => handleDeleteInv(inv.id)} className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors" style={{ color: "#55556a" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#f87171")} onMouseLeave={e => (e.currentTarget.style.color = "#55556a")}>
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
        </div>
      </div>

      {/* Modal — Novo/Editar investimento */}
      <Modal isOpen={invModal} onClose={closeInvModal} title={editingInv ? "Editar Investimento" : "Novo Investimento"}>
        <form onSubmit={handleInvSubmit} className="space-y-4">
          <Input label="Nome do ativo" placeholder="Ex: Tesouro IPCA+ 2035, ITSA4, Bitcoin..."
            value={invForm.name} onChange={(e) => setInvForm({ ...invForm, name: e.target.value })} required />

          <Select label="Pilar" value={invForm.pillar} onChange={(e) => setInvForm({ ...invForm, pillar: e.target.value as Pillar, type: "" })}>
            {Object.entries(PILLAR_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>

          <Select label="Tipo" value={invForm.type} onChange={(e) => setInvForm({ ...invForm, type: e.target.value })} required>
            <option value="">Selecione o tipo...</option>
            {INVESTMENT_TYPES[invForm.pillar].map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Valor investido (R$)" type="number" step="0.01" min="0" placeholder="0,00"
              value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} required />
            <Input label="Valor atual (R$)" type="number" step="0.01" min="0" placeholder="0,00"
              value={invForm.currentValue} onChange={(e) => setInvForm({ ...invForm, currentValue: e.target.value })} required />
          </div>

          <Input label="Instituição (opcional)" placeholder="Ex: XP, NuInvest, Binance..."
            value={invForm.institution} onChange={(e) => setInvForm({ ...invForm, institution: e.target.value })} />

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={closeInvModal}>Cancelar</Button>
            <Button type="submit" className="flex-1">{editingInv ? "Salvar" : "Adicionar"}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal — Config FIRE */}
      <Modal isOpen={fireModal} onClose={() => setFireModal(false)} title="🔥 Configuração FIRE">
        <div className="mb-4 p-4 rounded-xl text-sm" style={{ background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.2)", color: "#f97316" }}>
          <strong>Regra dos 4%:</strong> o número FIRE é o quanto você precisa ter investido para retirar 4% ao ano (ou o % que definir) e viver dos rendimentos para sempre, sem trabalhar.
        </div>
        <form onSubmit={handleFireSubmit} className="space-y-4">
          <Input label="Gasto mensal desejado na aposentadoria (R$)" type="number" step="0.01" min="0" placeholder="Ex: 8000"
            value={fireForm.monthlyExpenses} onChange={(e) => setFireForm({ ...fireForm, monthlyExpenses: e.target.value })} required />

          <div className="grid grid-cols-3 gap-3">
            <Input label="Taxa de retirada (%)" type="number" step="0.1" min="0.1" max="20" placeholder="4"
              value={fireForm.withdrawalRate} onChange={(e) => setFireForm({ ...fireForm, withdrawalRate: e.target.value })} required />
            <Input label="Retorno esperado (%)" type="number" step="0.1" min="0" placeholder="10"
              value={fireForm.expectedReturn} onChange={(e) => setFireForm({ ...fireForm, expectedReturn: e.target.value })} required />
            <Input label="Inflação (%)" type="number" step="0.1" min="0" placeholder="4.5"
              value={fireForm.inflationRate} onChange={(e) => setFireForm({ ...fireForm, inflationRate: e.target.value })} required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Sua idade atual" type="number" min="1" max="120" placeholder="Ex: 28"
              value={fireForm.currentAge} onChange={(e) => setFireForm({ ...fireForm, currentAge: e.target.value })} />
            <Input label="Idade alvo para se aposentar" type="number" min="1" max="120" placeholder="Ex: 45"
              value={fireForm.targetAge} onChange={(e) => setFireForm({ ...fireForm, targetAge: e.target.value })} />
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setFireModal(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1" style={{ background: "linear-gradient(135deg, #f97316, #eab308)" }}>
              Salvar configuração
            </Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
