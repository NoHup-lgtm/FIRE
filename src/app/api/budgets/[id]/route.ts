import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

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
