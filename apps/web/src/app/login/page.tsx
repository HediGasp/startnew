"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha, lembrar }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErro(json.error || "Não foi possível entrar.");
        return;
      }
      router.push("/painel");
      router.refresh();
    } catch {
      setErro("Erro de conexão com o servidor.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: "var(--bg)" }}
    >
      <form onSubmit={handleSubmit} className="card w-full max-w-sm p-6 space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-lg"
            style={{ backgroundColor: "var(--primary)", color: "#0B111E" }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-bold">Gestão 3D Prints</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Entre para sincronizar seus dados com o banco na nuvem.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Senha
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="input-field"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={lembrar}
              onChange={(e) => setLembrar(e.target.checked)}
            />
            <span style={{ color: "var(--text-muted)" }}>
              Lembrar-me neste dispositivo (90 dias)
            </span>
          </label>
        </div>

        {erro && (
          <p className="text-xs text-center font-medium" style={{ color: "var(--error)" }}>
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="btn-primary w-full text-sm disabled:opacity-50"
        >
          {carregando ? "Entrando..." : "Entrar"}
        </button>

        <p className="text-[11px] text-center" style={{ color: "var(--text-muted)" }}>
          Acesso restrito aos usuários cadastrados (sem cadastro público).
        </p>
      </form>
    </div>
  );
}
