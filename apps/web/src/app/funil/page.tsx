"use client";

import React, { useMemo, useState } from "react";
import { formatBRL, parseNumberBR, type MarcaId } from "@gestao3d/core";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import {
  useAppStore,
  type MotivoRecusa,
  type OportunidadeEtapa,
} from "@/lib/store";

const COLUNAS: { id: OportunidadeEtapa; label: string; cor: string }[] = [
  { id: "novo", label: "Novo", cor: "#9aa6be" },
  { id: "em_conversa", label: "Em conversa", cor: "#00aeef" },
  { id: "orcado", label: "Orçado", cor: "#ffe600" },
  { id: "ganho", label: "Ganho", cor: "#80c342" },
  { id: "perdido", label: "Perdido", cor: "#ff7b72" },
];

const MOTIVOS: { id: MotivoRecusa; label: string }[] = [
  { id: "preco", label: "Preço" },
  { id: "prazo", label: "Prazo" },
  { id: "sumiu", label: "Sumiu" },
  { id: "outro", label: "Outro" },
];

export default function FunilPage() {
  const {
    oportunidades,
    canais,
    marcaFilter,
    addOportunidade,
    updateOportunidade,
    deleteOportunidade,
  } = useAppStore();

  const [clienteNome, setClienteNome] = useState("");
  const [titulo, setTitulo] = useState("");
  const [marcaId, setMarcaId] = useState<MarcaId>("creajoy");
  const [canalId, setCanalId] = useState("direto");
  const [valor, setValor] = useState("");
  const [proximoRetorno, setProximoRetorno] = useState("");

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<OportunidadeEtapa | null>(null);
  const [perdendoId, setPerdendoId] = useState<string | null>(null);

  const filtradas = useMemo(() => {
    if (marcaFilter === "todas") return oportunidades;
    return oportunidades.filter((o) => o.marcaId === marcaFilter);
  }, [oportunidades, marcaFilter]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteNome.trim() || !titulo.trim()) return;
    addOportunidade({
      marcaId,
      clienteNome: clienteNome.trim(),
      titulo: titulo.trim(),
      canalId,
      etapa: "novo",
      valorEstimadoCentavos: Math.max(0, Math.round(parseNumberBR(valor) * 100)),
      proximoRetorno,
    });
    setClienteNome("");
    setTitulo("");
    setValor("");
    setProximoRetorno("");
  }

  function handleDrop(etapa: OportunidadeEtapa, e: React.DragEvent) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || draggingId;
    if (id) {
      if (etapa === "perdido") {
        setPerdendoId(id);
      } else {
        updateOportunidade(id, { etapa, motivoPerda: undefined });
      }
    }
    setDraggingId(null);
    setDragOverCol(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Funil de prospecção</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Arraste as oportunidades entre as etapas. Ao mover para <strong>Perdido</strong>, registre o motivo.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Nova oportunidade
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            required
            className="input-field"
            placeholder="Nome do cliente"
            value={clienteNome}
            onChange={(e) => setClienteNome(e.target.value)}
          />
          <input
            required
            className="input-field lg:col-span-2"
            placeholder="O que pediu? Ex.: 20 chaveiros logo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
          <select
            className="input-field"
            value={marcaId}
            onChange={(e) => setMarcaId(e.target.value as MarcaId)}
          >
            <option value="creajoy">Creajoy Lab</option>
            <option value="pilab">Pi Lab</option>
          </select>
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
          <input
            inputMode="decimal"
            className="input-field tabular-nums"
            placeholder="Valor est. (R$)"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
            <span>Próximo retorno:</span>
            <input
              type="date"
              className="input-field w-auto min-h-[38px]"
              value={proximoRetorno}
              onChange={(e) => setProximoRetorno(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Adicionar ao funil
          </button>
        </div>
      </form>

      {perdendoId && (
        <div
          className="card p-4 flex flex-wrap items-center gap-2"
          style={{
            borderColor: "var(--error)",
            backgroundColor: "color-mix(in srgb, var(--error) 10%, var(--surface))",
          }}
        >
          <span className="text-xs font-semibold">Motivo da perda:</span>
          {MOTIVOS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                updateOportunidade(perdendoId, {
                  etapa: "perdido",
                  motivoPerda: m.id,
                });
                setPerdendoId(null);
              }}
              className="btn-secondary text-xs min-h-[34px]"
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPerdendoId(null)}
            className="text-xs underline ml-2 cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            Cancelar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {COLUNAS.map((col) => {
          const itens = filtradas.filter((o) => o.etapa === col.id);
          const isOver = dragOverCol === col.id;
          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(col.id, e)}
              className="card p-3 space-y-2.5 min-h-[220px]"
              style={{
                borderColor: isOver ? "var(--primary)" : "var(--border)",
                borderStyle: isOver ? "dashed" : "solid",
              }}
            >
              <h3
                className="text-[11px] font-bold uppercase tracking-wide"
                style={{ color: col.cor }}
              >
                {col.label} ({itens.length})
              </h3>

              {itens.length === 0 ? (
                <p className="text-[11px] py-4 text-center" style={{ color: "var(--text-muted)" }}>
                  Arraste aqui
                </p>
              ) : (
                itens.map((op) => (
                  <div
                    key={op.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(op.id);
                      e.dataTransfer.setData("text/plain", op.id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverCol(null);
                    }}
                    className="rounded-lg border p-2.5 space-y-1.5 text-xs cursor-grab active:cursor-grabbing"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="flex items-start gap-1 min-w-0">
                        <GripVertical className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: "var(--text-muted)" }} />
                        <div className="min-w-0">
                          <p className="font-bold truncate">{op.titulo}</p>
                          <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                            {op.clienteNome}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteOportunidade(op.id)}
                        style={{ color: "var(--error)" }}
                        className="cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] tabular-nums pl-4">
                      <span style={{ color: "var(--primary)" }} className="font-semibold">
                        {op.valorEstimadoCentavos > 0
                          ? formatBRL(op.valorEstimadoCentavos)
                          : "Sem valor"}
                      </span>
                      <span style={{ color: "var(--text-muted)" }}>
                        {op.marcaId === "creajoy" ? "Creajoy" : "Pi Lab"}
                      </span>
                    </div>
                    {op.proximoRetorno && (
                      <p className="text-[10px] pl-4" style={{ color: "var(--text-muted)" }}>
                        Retorno: {new Date(`${op.proximoRetorno}T12:00:00`).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                    {op.motivoPerda && (
                      <p className="text-[10px] pl-4" style={{ color: "var(--error)" }}>
                        Motivo: {op.motivoPerda}
                      </p>
                    )}
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
