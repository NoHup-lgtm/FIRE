import type { Metadata } from "next";

export const metadata: Metadata = { title: "MeuFin — Entrar" };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        background:
          "radial-gradient(ellipse 70% 60% at 10% -5%, rgba(124,58,237,0.35) 0%, transparent 55%), radial-gradient(ellipse 55% 45% at 90% 105%, rgba(249,115,22,0.25) 0%, transparent 55%), #0f0f13",
      }}
    >
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5"
            style={{
              background: "linear-gradient(135deg, #7c3aed 0%, #f97316 100%)",
              boxShadow: "0 8px 32px rgba(124,58,237,0.4)",
            }}
          >
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">MeuFin</h1>
          <p className="mt-1 text-sm" style={{ color: "#8888aa" }}>Controle financeiro inteligente</p>
        </div>

        {children}
      </div>
    </div>
  );
}
