"use client";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Toast, useToast } from "@/components/ui/toast";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [profileModal, setProfileModal] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);

  // Sync form quando sessão carrega
  useEffect(() => {
    if (session?.user) {
      setProfileForm({ name: session.user.name || "", email: session.user.email || "" });
    }
  }, [session?.user]);

  const initial = session?.user?.name?.charAt(0).toUpperCase() || "U";

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/settings/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileForm),
    });
    setSaving(false);
    if (res.ok) {
      await update({ name: profileForm.name });
      setProfileModal(false);
      showToast("Perfil atualizado!", "success");
    } else {
      const d = await res.json();
      showToast(d.error || "Erro ao salvar", "error");
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (passwordForm.next !== passwordForm.confirm) {
      showToast("As senhas não coincidem", "error");
      return;
    }
    if (passwordForm.next.length < 6) {
      showToast("Nova senha deve ter no mínimo 6 caracteres", "error");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/settings/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current: passwordForm.current, next: passwordForm.next }),
    });
    setSaving(false);
    if (res.ok) {
      setPasswordModal(false);
      setPasswordForm({ current: "", next: "", confirm: "" });
      showToast("Senha alterada com sucesso!", "success");
    } else {
      const d = await res.json();
      showToast(d.error || "Erro ao alterar senha", "error");
    }
  }

  const infoRows = [
    { label: "Versão", value: "1.0.0" },
    { label: "Framework", value: "Next.js 16" },
    { label: "Banco de dados", value: "SQLite via Prisma 7" },
    { label: "Autenticação", value: "NextAuth v5" },
    { label: "IA", value: "OpenAI gpt-4o-mini" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#8888aa" }}>Conta</p>
        <h1 className="text-2xl font-black text-white">Configurações</h1>
      </div>

      {/* Profile card */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8888aa" }}>Perfil</p>
          <button
            onClick={() => setProfileModal(true)}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors"
            style={{ background: "rgba(124,58,237,0.1)", color: "#a78bfa", border: "1px solid rgba(124,58,237,0.2)" }}
          >
            Editar perfil
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black flex-shrink-0"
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

      {/* Security */}
      <div className="glass rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Segurança</p>
        <div className="flex items-center justify-between py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div>
            <p className="text-sm font-semibold text-white">Senha</p>
            <p className="text-xs mt-0.5" style={{ color: "#55556a" }}>Altere sua senha de acesso</p>
          </div>
          <button
            onClick={() => setPasswordModal(true)}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors"
            style={{ background: "rgba(249,115,22,0.1)", color: "#f97316", border: "1px solid rgba(249,115,22,0.2)" }}
          >
            Alterar senha
          </button>
        </div>
      </div>

      {/* About */}
      <div className="glass rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "#8888aa" }}>Sobre o MeuFin</p>
        <div className="space-y-0">
          {infoRows.map((item, i) => (
            <div
              key={item.label}
              className="flex justify-between items-center py-3"
              style={{ borderBottom: i < infoRows.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}
            >
              <span className="text-sm" style={{ color: "#8888aa" }}>{item.label}</span>
              <span className="text-sm font-semibold text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal — Editar Perfil */}
      <Modal isOpen={profileModal} onClose={() => setProfileModal(false)} title="Editar Perfil">
        <form onSubmit={handleProfileSave} className="space-y-4">
          <Input
            label="Nome"
            placeholder="Seu nome"
            value={profileForm.name}
            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            required
          />
          <Input
            label="E-mail"
            type="email"
            placeholder="seu@email.com"
            value={profileForm.email}
            onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
            required
          />
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setProfileModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal — Alterar Senha */}
      <Modal isOpen={passwordModal} onClose={() => setPasswordModal(false)} title="Alterar Senha">
        <form onSubmit={handlePasswordSave} className="space-y-4">
          <Input
            label="Senha atual"
            type="password"
            placeholder="••••••••"
            value={passwordForm.current}
            onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
            required
          />
          <Input
            label="Nova senha"
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={passwordForm.next}
            onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
            required
          />
          <Input
            label="Confirmar nova senha"
            type="password"
            placeholder="Repita a nova senha"
            value={passwordForm.confirm}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
            required
          />
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setPasswordModal(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={saving}
              style={{ background: "linear-gradient(135deg, #f97316, #eab308)" }}
            >
              {saving ? "Salvando..." : "Alterar senha"}
            </Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
