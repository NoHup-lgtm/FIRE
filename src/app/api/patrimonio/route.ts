import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const fireSchema = z.object({
  monthlyExpenses: z.number().min(0),
  withdrawalRate: z.number().min(0.1).max(20),
  expectedReturn: z.number().min(0).max(50),
  inflationRate: z.number().min(0).max(30),
  currentAge: z.number().int().min(1).max(120).optional().nullable(),
  targetAge: z.number().int().min(1).max(120).optional().nullable(),
});

export async function GET() {
  try {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [investments, fireConfig] = await Promise.all([
    prisma.investment.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "asc" } }),
    prisma.fireConfig.findUnique({ where: { userId: session.user.id } }),
  ]);

  const totalInvested = investments.reduce((s, i) => s + i.amount, 0);
  const totalCurrentValue = investments.reduce((s, i) => s + i.currentValue, 0);
  const totalReturn = totalInvested > 0 ? ((totalCurrentValue - totalInvested) / totalInvested) * 100 : 0;

  // Group by pillar
  const PILLARS = ["renda-fixa", "renda-variavel", "protecao", "internacional"] as const;
  const byPillar = PILLARS.map((p) => {
    const items = investments.filter((i) => i.pillar === p);
    return {
      pillar: p,
      total: items.reduce((s, i) => s + i.currentValue, 0),
      count: items.length,
    };
  });

  // FIRE calc
  let fireNumber = 0;
  let fireProgress = 0;
  let yearsToFire = null as number | null;
  let monthlyToFire = null as number | null;

  if (fireConfig) {
    const { monthlyExpenses, withdrawalRate, expectedReturn, inflationRate } = fireConfig;
    // FIRE number = gasto anual / (taxa de retirada / 100)
    const annualExpenses = monthlyExpenses * 12;
    fireNumber = annualExpenses / (withdrawalRate / 100);
    fireProgress = fireNumber > 0 ? Math.min(100, (totalCurrentValue / fireNumber) * 100) : 0;

    // Anos para atingir o FIRE (fórmula composta)
    // FV = PV*(1+r)^n + PMT*((1+r)^n - 1)/r  → resolver para n
    const realReturn = (1 + expectedReturn / 100) / (1 + inflationRate / 100) - 1; // retorno real
    if (realReturn > 0 && totalCurrentValue < fireNumber) {
      const remaining = fireNumber - totalCurrentValue;
      // Aproximação: n = log(FV/PV) / log(1+r) sem aportes mensais
      yearsToFire = Math.ceil(Math.log(fireNumber / Math.max(totalCurrentValue, 1)) / Math.log(1 + realReturn));
      // Aporte mensal necessário para atingir em (targetAge - currentAge) anos
      if (fireConfig.currentAge && fireConfig.targetAge) {
        const n = (fireConfig.targetAge - fireConfig.currentAge) * 12;
        const monthlyRate = realReturn / 12;
        if (n > 0 && monthlyRate > 0) {
          const fvExisting = totalCurrentValue * Math.pow(1 + monthlyRate, n);
          const needed = remaining - fvExisting;
          monthlyToFire = needed > 0 ? Math.ceil(needed * monthlyRate / (Math.pow(1 + monthlyRate, n) - 1)) : 0;
        }
      }
    }
  }

  return NextResponse.json({
    investments,
    totalInvested,
    totalCurrentValue,
    totalReturn,
    byPillar,
    fireConfig,
    fireNumber,
    fireProgress,
    yearsToFire,
    monthlyToFire,
  });
  } catch (err) {
    console.error("[GET /api/patrimonio]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = fireSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const config = await prisma.fireConfig.upsert({
    where: { userId: session.user.id },
    update: parsed.data,
    create: { ...parsed.data, userId: session.user.id },
  });
  return NextResponse.json(config);
  } catch (err) {
    console.error("[POST /api/patrimonio]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
