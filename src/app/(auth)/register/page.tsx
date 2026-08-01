"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Erro ao criar conta");
      setLoading(false);
      return;
    }

    router.push("/login?registered=1");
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
        <h2 className="text-xl font-black text-white mb-1">Criar sua conta</h2>
        <p className="text-sm" style={{ color: "#8888aa" }}>Comece a controlar seu dinheiro hoje</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nome completo"
          type="text"
          placeholder="Seu nome"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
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
          placeholder="Mínimo 6 caracteres"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
          minLength={6}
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
          Criar conta grátis
        </Button>
      </form>

      <div
        className="mt-5 pt-5 text-center text-sm"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)", color: "#8888aa" }}
      >
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold" style={{ color: "#a78bfa" }}>
          Entrar
        </Link>
      </div>
    </div>
  );
}
