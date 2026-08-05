"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email: form.email,
        password: form.password,
        redirect: false,
      });

      // result pode ser undefined em algumas versões do NextAuth v5
      if (!result || result.error || !result.ok) {
        setError("Email ou senha inválidos");
      } else {
        // Força navegação hard para garantir que o cookie de sessão seja lido
        window.location.href = "/dashboard";
      }
    } catch {
      setError("Erro ao conectar. Tente novamente.");
    }
    setLoading(false);
  }

  return (
    <div
      className="rounded-2xl p-7"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.09)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div className="mb-6">
        <h2 className="text-xl font-black text-white mb-1">Bem-vindo de volta</h2>
        <p className="text-sm" style={{ color: "#8888aa" }}>Entre na sua conta para continuar</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          placeholder="seu@email.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <Input
          label="Senha"
          type="password"
          placeholder="••••••••"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />

        {error && (
          <div
            className="text-sm px-4 py-3 rounded-xl"
            style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", color: "#f87171" }}
          >
            {error}
          </div>
        )}

        <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
          Entrar
        </Button>
      </form>

      <div
        className="mt-5 pt-5 text-center text-sm"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)", color: "#8888aa" }}
      >
        Não tem conta?{" "}
        <Link href="/register" className="font-semibold" style={{ color: "#a78bfa" }}>
          Criar conta grátis
        </Link>
      </div>
    </div>
  );
}
