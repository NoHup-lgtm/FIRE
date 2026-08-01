import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email já cadastrado" }, { status: 400 });
  }

  const hashed = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { name, email, password: hashed },
    select: { id: true, name: true, email: true },
  });

  // Create default categories
  const defaultCategories = [
    { name: "Salário", color: "#22c55e", icon: "briefcase", type: "income" },
    { name: "Freelance", color: "#10b981", icon: "dollar-sign", type: "income" },
    { name: "Investimentos", color: "#06b6d4", icon: "trending-up", type: "income" },
    { name: "Alimentação", color: "#f97316", icon: "utensils", type: "expense" },
    { name: "Moradia", color: "#6366f1", icon: "home", type: "expense" },
    { name: "Transporte", color: "#8b5cf6", icon: "car", type: "expense" },
    { name: "Saúde", color: "#ef4444", icon: "heart", type: "expense" },
    { name: "Lazer", color: "#ec4899", icon: "gamepad", type: "expense" },
    { name: "Educação", color: "#3b82f6", icon: "book", type: "expense" },
    { name: "Roupas", color: "#eab308", icon: "shopping-bag", type: "expense" },
  ];

  await prisma.category.createMany({
    data: defaultCategories.map((cat) => ({ ...cat, userId: user.id })),
  });

  return NextResponse.json(user, { status: 201 });
}
