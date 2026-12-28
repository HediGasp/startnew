"use client";

import React, { useState } from "react";
import { MessageCircle, Plus, Trash2, Users } from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function ClientesPage() {
  const { clientes, canais, addCliente, deleteCliente } = useAppStore();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [canalId, setCanalId] = useState("direto");
  const [notas, setNotas] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    addCliente({
      nome: nome.trim(),
      telefone: telefone.trim(),
      instagram: instagram.trim(),
      canalId,
      tipo: "prospecto",
      notas: notas.trim(),
    });
    setNome("");
    setTelefone("");
    setInstagram("");
    setNotas("");
  }

  function whatsappUrl(tel: string) {
    const digits = tel.replace(/\D/g, "");
    if (!digits) return null;
    const withCountry = digits.length <= 11 ? `55${digits}` : digits;
    return `https://wa.me/${withCountry}`;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Clientes</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Contatos compartilhados entre Creajoy Lab e Pi Lab.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Novo contato
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            className="input-field"
            placeholder="Nome completo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <input
            type="tel"
            className="input-field"
            placeholder="WhatsApp (DDD + número)"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
          <input
            type="text"
            className="input-field"
            placeholder="@instagram"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
          />
          <select
            className="input-field"
            value={canalId}
            onChange={(e) => setCanalId(e.target.value)}
          >
            {canais.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            className="input-field flex-1"
            placeholder="Anotações (opcional)"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Cadastrar
          </button>
        </div>
      </form>

      {clientes.length === 0 ? (
        <div className="card p-8 text-center space-y-2">
          <Users className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhum cliente cadastrado</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {clientes.map((c) => {
            const wa = whatsappUrl(c.telefone);
            const canalNome = canais.find((x) => x.id === c.canalId)?.nome ?? c.canalId;
            return (
              <div
                key={c.id}
                className="card p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">{c.nome}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {canalNome}
                    {c.telefone ? ` · ${c.telefone}` : ""}
                    {c.instagram ? ` · ${c.instagram}` : ""}
                  </p>
                  {c.notas && (
                    <p className="text-xs pt-0.5" style={{ color: "var(--text-muted)" }}>
                      {c.notas}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-xs min-h-[38px]"
                      style={{ color: "var(--success)" }}
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteCliente(c.id)}
                    className="btn-secondary text-xs min-h-[38px]"
                    style={{ color: "var(--error)" }}
                    aria-label="Excluir cliente"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
