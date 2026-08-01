import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  categoryId: z.string(),
  amount: z.number().positive(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000),
});

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = parseInt(searchParams.get("month") || String(new Date().getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const [budgets, categories, transactions] = await Promise.all([
    prisma.budget.findMany({
      where: { userId: session.user.id, month, year },
      include: { category: true },
    }),
    prisma.category.findMany({
      where: { userId: session.user.id, type: "expense" },
    }),
    prisma.transaction.findMany({
      where: { userId: session.user.id, type: "expense", date: { gte: start, lte: end } },
      select: { categoryId: true, amount: true },
    }),
  ]);

  // Calculate spent per category this month
  const spentByCategory: Record<string, number> = {};
  for (const tx of transactions) {
    const key = tx.categoryId || "__none__";
    spentByCategory[key] = (spentByCategory[key] || 0) + tx.amount;
  }

  const result = budgets.map((b) => ({
    ...b,
    spent: spentByCategory[b.categoryId] || 0,
  }));

  return NextResponse.json({ budgets: result, categories });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const budget = await prisma.budget.upsert({
    where: {
      categoryId_userId_month_year: {
        categoryId: parsed.data.categoryId,
        userId: session.user.id,
        month: parsed.data.month,
        year: parsed.data.year,
      },
    },
    update: { amount: parsed.data.amount },
    create: { ...parsed.data, userId: session.user.id },
    include: { category: true },
  });

  return NextResponse.json(budget, { status: 201 });
}
