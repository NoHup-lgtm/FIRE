"use client";
import { useSession } from "next-auth/react";

export default function SettingsPage() {
  const { data: session } = useSession();
  const initial = session?.user?.name?.charAt(0).toUpperCase() || "U";

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#8888aa" }}>Conta</p>
        <h1 className="text-2xl font-black text-white">Configurações</h1>
      </div>

      {/* Profile card */}
      <div className="glass rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Perfil</p>
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl font-black flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #7c3aed, #f97316)" }}
          >
            {initial}
          </div>
          <div>
            <p className="text-base font-bold text-white">{session?.user?.name || "Usuário"}</p>
            <p className="text-sm" style={{ color: "#8888aa" }}>{session?.user?.email}</p>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="glass rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Sobre o MeuFin</p>
        <div className="space-y-0">
          {[
            { label: "Versão", value: "1.0.0" },
            { label: "Framework", value: "Next.js 16" },
            { label: "Banco de dados", value: "SQLite via Prisma 7" },
            { label: "Autenticação", value: "NextAuth v5" },
          ].map((item) => (
            <div key={item.label} className="flex justify-between items-center py-3"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <span className="text-sm" style={{ color: "#8888aa" }}>{item.label}</span>
              <span className="text-sm font-semibold text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
