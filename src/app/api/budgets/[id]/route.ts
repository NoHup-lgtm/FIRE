import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const { amount } = await request.json();
    if (!amount || isNaN(parseFloat(amount))) return NextResponse.json({ error: "amount inválido" }, { status: 400 });
    const budget = await prisma.budget.findUnique({ where: { id } });
    if (!budget || budget.userId !== session.user.id)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await prisma.budget.update({ where: { id }, data: { amount: parseFloat(amount) } });
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const budget = await prisma.budget.findUnique({ where: { id } });
  if (!budget || budget.userId !== session.user.id)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.budget.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
