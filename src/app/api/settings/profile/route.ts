import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { name, email } = await request.json();
    if (!name?.trim()) return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 });
    if (!email?.trim()) return NextResponse.json({ error: "E-mail é obrigatório" }, { status: 400 });

    // Verifica se e-mail já está em uso por outro usuário
    if (email !== session.user.email) {
      const exists = await prisma.user.findFirst({
        where: { email, NOT: { id: session.user.id } },
      });
      if (exists) return NextResponse.json({ error: "E-mail já está em uso" }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { name: name.trim(), email: email.trim().toLowerCase() },
      select: { id: true, name: true, email: true },
    });
    return NextResponse.json(user);
  } catch (err) {
    console.error("[PUT /api/settings/profile]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
