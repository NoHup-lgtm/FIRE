import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = parseInt(searchParams.get("month") || String(new Date().getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const prevMonthDate = new Date(year, month - 2, 1);
  const prevStart = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), 1);
  const prevEnd = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1, 0, 23, 59, 59);

  const [transactions, goals, budgets, prevTransactions] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: session.user.id, date: { gte: start, lte: end } },
      include: { category: true },
    }),
    prisma.goal.findMany({ where: { userId: session.user.id, completed: false } }),
    prisma.budget.findMany({
      where: { userId: session.user.id, month, year },
      include: { category: true },
    }),
    prisma.transaction.findMany({
      where: { userId: session.user.id, date: { gte: prevStart, lte: prevEnd } },
      select: { type: true, amount: true },
    }),
  ]);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum: number, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum: number, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  // Group expenses by category
  const expenseByCategory: Record<string, { name: string; amount: number; color: string }> = {};
  for (const t of transactions.filter((t) => t.type === "expense")) {
    const key = t.categoryId || "sem-categoria";
    const name = t.category?.name || "Sem categoria";
    const color = t.category?.color || "#64748b";
    if (!expenseByCategory[key]) expenseByCategory[key] = { name, amount: 0, color };
    expenseByCategory[key].amount += t.amount;
  }

  // Last 6 months trend — uma única query em vez de 6
  const trendStart = new Date(year, month - 7, 1);
  const trendEnd = new Date(year, month, 0, 23, 59, 59);
  const allTrendTx = await prisma.transaction.findMany({
    where: { userId: session.user.id, date: { gte: trendStart, lte: trendEnd } },
    select: { type: true, amount: true, date: true },
  });
  const trendData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1);
    const mStart = new Date(d.getFullYear(), d.getMonth(), 1);
    const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const txs = allTrendTx.filter((t) => t.date >= mStart && t.date <= mEnd);
    trendData.push({
      month: d.toLocaleString("pt-BR", { month: "short" }),
      income: txs.filter((t) => t.type === "income").reduce((s: number, t) => s + t.amount, 0),
      expense: txs.filter((t) => t.type === "expense").reduce((s: number, t) => s + t.amount, 0),
    });
  }

  // ── Score Financeiro (0–100) ──────────────────────────────────────
  // Critério 1: taxa de economia (peso 40)
  const savingsRate = totalIncome > 0 ? (totalIncome - totalExpense) / totalIncome : 0;
  const scoreEconomy = Math.max(0, Math.min(40, Math.round(savingsRate * 40)));

  // Critério 2: orçamentos respeitados (peso 30)
  let scoreBudget = 30; // começa cheio se não tem orçamentos definidos
  if (budgets.length > 0) {
    const spentByCategory: Record<string, number> = {};
    for (const t of transactions.filter((t) => t.type === "expense")) {
      const k = t.categoryId || "__none__";
      spentByCategory[k] = (spentByCategory[k] || 0) + t.amount;
    }
    const respected = budgets.filter((b) => (spentByCategory[b.categoryId] || 0) <= b.amount).length;
    scoreBudget = Math.round((respected / budgets.length) * 30);
  }

  // Critério 3: progresso das metas (peso 20)
  let scoreGoals = 20; // cheio se não tem metas
  if (goals.length > 0) {
    const avgProgress = goals.reduce((s, g) => s + Math.min(1, g.currentAmount / g.targetAmount), 0) / goals.length;
    scoreGoals = Math.round(avgProgress * 20);
  }

  // Critério 4: regularidade de registros (peso 10) — tem transações este mês
  const scoreActivity = transactions.length >= 5 ? 10 : Math.round((transactions.length / 5) * 10);

  const score = scoreEconomy + scoreBudget + scoreGoals + scoreActivity;

  const scoreLabel =
    score >= 85 ? "Excelente" :
    score >= 70 ? "Muito bom" :
    score >= 50 ? "Regular"   :
    score >= 30 ? "Atenção"   : "Crítico";

  const scoreColor =
    score >= 85 ? "#22d3a0" :
    score >= 70 ? "#06b6d4" :
    score >= 50 ? "#a78bfa" :
    score >= 30 ? "#f97316" : "#f87171";

  return NextResponse.json({
    totalIncome,
    totalExpense,
    balance,
    expenseByCategory: Object.values(expenseByCategory),
    recentTransactions: transactions.slice(0, 5),
    goals: goals.slice(0, 3),
    trendData,
    score,
    scoreLabel,
    scoreColor,
    scoreBreakdown: { economy: scoreEconomy, budget: scoreBudget, goals: scoreGoals, activity: scoreActivity },
    prevIncome: prevTransactions.filter((t) => t.type === "income").reduce((s: number, t) => s + t.amount, 0),
    prevExpense: prevTransactions.filter((t) => t.type === "expense").reduce((s: number, t) => s + t.amount, 0),
  });
}
