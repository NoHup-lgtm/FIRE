import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { current, next } = await request.json();
    if (!current || !next) return NextResponse.json({ error: "Campos obrigatórios" }, { status: 400 });
    if (next.length < 6) return NextResponse.json({ error: "Nova senha deve ter no mínimo 6 caracteres" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.password) return NextResponse.json({ error: "Conta sem senha cadastrada" }, { status: 400 });

    const match = await bcrypt.compare(current, user.password);
    if (!match) return NextResponse.json({ error: "Senha atual incorreta" }, { status: 400 });

    const hashed = await bcrypt.hash(next, 12);
    await prisma.user.update({ where: { id: session.user.id }, data: { password: hashed } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/settings/password]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
