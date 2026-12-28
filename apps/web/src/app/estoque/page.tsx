"use client";

import React, { useState } from "react";
import { formatBRL, parseNumberBR } from "@gestao3d/core";
import {
  Check,
  GripVertical,
  History,
  Minus,
  Package,
  Plus,
  Trash2,
} from "lucide-react";
import { useAppStore, type Rolo, type RoloSituacao } from "@/lib/store";

const COLUNAS: {
  id: RoloSituacao;
  titulo: string;
  cor: string;
  vazio: string;
}[] = [
  {
    id: "lacrado",
    titulo: "Rolos lacrados",
    cor: "var(--success)",
    vazio: "Arraste um rolo aqui ou cadastre acima.",
  },
  {
    id: "aberto",
    titulo: "Rolos abertos",
    cor: "var(--primary)",
    vazio: "Arraste um rolo lacrado para cá quando abrir.",
  },
  {
    id: "acabado",
    titulo: "Rolos acabados",
    cor: "var(--text-muted)",
    vazio: "Arraste um rolo aberto para cá quando terminar.",
  },
];

const LABEL_SITUACAO: Record<RoloSituacao, string> = {
  lacrado: "Lacrado",
  aberto: "Aberto",
  acabado: "Acabado",
};

function formatDataHora(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function duracaoEntre(inicioIso?: string, fimIso?: string): string | null {
  if (!inicioIso || !fimIso) return null;
  const diffMs = new Date(fimIso).getTime() - new Date(inicioIso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return null;
  const dias = Math.floor(diffMs / 86_400_000);
  const horas = Math.floor((diffMs % 86_400_000) / 3_600_000);
  if (dias >= 1) return `${dias}d ${horas}h`;
  return `${Math.max(1, horas)}h`;
}

export default function EstoquePage() {
  const {
    rolos,
    insumos,
    addRolo,
    moverRolo,
    deleteRolo,
    addInsumo,
    ajustarInsumo,
    deleteInsumo,
  } = useAppStore();

  const [material, setMaterial] = useState("PLA");
  const [cor, setCor] = useState("");
  const [marca, setMarca] = useState("");
  const [pesoG, setPesoG] = useState("1000");
  const [preco, setPreco] = useState("");
  const [situacao, setSituacao] = useState<RoloSituacao>("lacrado");

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<RoloSituacao | null>(null);
  const [historicoAbertoId, setHistoricoAbertoId] = useState<string | null>(
    null,
  );

  const [insNome, setInsNome] = useState("");
  const [insUn, setInsUn] = useState("un");
  const [insQtd, setInsQtd] = useState("10");
  const [insMin, setInsMin] = useState("5");
  const [insCusto, setInsCusto] = useState("");

  function handleAddRolo(e: React.FormEvent) {
    e.preventDefault();
    if (!cor.trim()) return;
    addRolo({
      material,
      cor: cor.trim(),
      marca: marca.trim() || "Padrão",
      pesoNominalG: Math.max(100, Math.round(parseNumberBR(pesoG) || 1000)),
      precoCentavos: Math.max(0, Math.round(parseNumberBR(preco) * 100)),
      situacao,
      dataCompra: new Date().toISOString().slice(0, 10),
    });
    setCor("");
    setMarca("");
    setPreco("");
    setSituacao("lacrado");
  }

  function handleAddInsumo(e: React.FormEvent) {
    e.preventDefault();
    if (!insNome.trim()) return;
    addInsumo({
      nome: insNome.trim(),
      unidade: insUn.trim() || "un",
      quantidade: Math.max(0, Math.round(parseNumberBR(insQtd))),
      minimo: Math.max(0, Math.round(parseNumberBR(insMin))),
      custoUnitarioCentavos: Math.max(
        0,
        Math.round(parseNumberBR(insCusto) * 100),
      ),
    });
    setInsNome("");
    setInsCusto("");
  }

  function handleDrop(colId: RoloSituacao, e: React.DragEvent) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || draggingId;
    if (id) {
      moverRolo(id, colId);
    }
    setDraggingId(null);
    setDragOverCol(null);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-8">
      <div>
        <h1 className="text-xl font-bold">Estoque de filamentos e insumos</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Arraste os rolos entre <strong>Lacrados → Abertos → Acabados</strong>. Cada movimentação fica registrada com data e hora.
        </p>
      </div>

      {/* Cadastrar rolo */}
      <form onSubmit={handleAddRolo} className="card p-4 sm:p-5 space-y-3">
        <h2
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--text-muted)" }}
        >
          Cadastrar rolo
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Material
            </label>
            <select
              className="input-field"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
            >
              <option value="PLA">PLA</option>
              <option value="PETG">PETG</option>
              <option value="ABS">ABS</option>
              <option value="ASA">ASA</option>
              <option value="TPU">TPU</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Cor
            </label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="Ex.: Preto"
              value={cor}
              onChange={(e) => setCor(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Marca
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Ex.: Masterprint"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Peso (g)
            </label>
            <input
              type="text"
              inputMode="numeric"
              className="input-field tabular-nums"
              value={pesoG}
              onChange={(e) => setPesoG(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Preço do rolo (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              className="input-field tabular-nums"
              placeholder="Ex.: 90,00"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Situação
            </label>
            <select
              className="input-field"
              value={situacao}
              onChange={(e) => setSituacao(e.target.value as RoloSituacao)}
            >
              <option value="lacrado">Lacrado</option>
              <option value="aberto">Aberto (em uso)</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Adicionar rolo
        </button>
      </form>

      {/* Quadro Kanban arrastável */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUNAS.map((col) => {
          const itens = rolos.filter((r) => r.situacao === col.id);
          const isOver = dragOverCol === col.id;
          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(col.id, e)}
              className="card p-4 space-y-2.5 min-h-[240px] transition-all"
              style={{
                borderColor: isOver ? "var(--primary)" : "var(--border)",
                borderStyle: isOver ? "dashed" : "solid",
                backgroundColor: isOver
                  ? "color-mix(in srgb, var(--primary) 8%, var(--surface))"
                  : "var(--surface)",
              }}
            >
              <div className="flex items-center justify-between">
                <h3
                  className="text-xs font-semibold uppercase tracking-wide"
                  style={{ color: col.cor }}
                >
                  {col.titulo} ({itens.length})
                </h3>
              </div>

              {itens.length === 0 ? (
                <p
                  className="text-xs py-6 text-center rounded-lg border border-dashed"
                  style={{
                    color: "var(--text-muted)",
                    borderColor: "var(--border)",
                  }}
                >
                  {col.vazio}
                </p>
              ) : (
                itens.map((r) => (
                  <RoloCard
                    key={r.id}
                    rolo={r}
                    dragging={draggingId === r.id}
                    historicoAberto={historicoAbertoId === r.id}
                    onToggleHistorico={() =>
                      setHistoricoAbertoId((cur) =>
                        cur === r.id ? null : r.id,
                      )
                    }
                    onDragStart={(e) => {
                      setDraggingId(r.id);
                      e.dataTransfer.setData("text/plain", r.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverCol(null);
                    }}
                    onMove={(para) => moverRolo(r.id, para)}
                    onDelete={() => deleteRolo(r.id)}
                  />
                ))
              )}
            </section>
          );
        })}
      </div>

      {/* Insumos */}
      <section className="card p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Insumos (argolas, ímãs, caixas)
          </h2>
        </div>

        <form
          onSubmit={handleAddInsumo}
          className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:items-end"
        >
          <div className="col-span-2">
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Nome do insumo
            </label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="Ex.: Argola chaveiro"
              value={insNome}
              onChange={(e) => setInsNome(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Unidade
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="un, m"
              value={insUn}
              onChange={(e) => setInsUn(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Qtd.
            </label>
            <input
              type="text"
              inputMode="numeric"
              className="input-field tabular-nums"
              value={insQtd}
              onChange={(e) => setInsQtd(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Mínimo
            </label>
            <input
              type="text"
              inputMode="numeric"
              className="input-field tabular-nums"
              value={insMin}
              onChange={(e) => setInsMin(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
              Custo un. (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              placeholder="0,00"
              value={insCusto}
              onChange={(e) => setInsCusto(e.target.value)}
            />
          </div>
          <div className="col-span-2 sm:col-span-6">
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Adicionar insumo
            </button>
          </div>
        </form>

        <div className="divide-y" style={{ borderColor: "var(--border)" }}>
          {insumos.map((i) => {
            const baixo = i.quantidade <= i.minimo;
            return (
              <div
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold">{i.nome}</span>
                  <span
                    className="ml-2 text-xs tabular-nums"
                    style={{
                      color: baixo ? "var(--warning)" : "var(--text-muted)",
                    }}
                  >
                    {i.custoUnitarioCentavos > 0
                      ? `${formatBRL(i.custoUnitarioCentavos)}/${i.unidade} · `
                      : ""}
                    mín. {i.minimo} {i.unidade} {baixo ? "• repor" : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <button
                    type="button"
                    onClick={() => ajustarInsumo(i.id, -1)}
                    className="btn-secondary px-2.5 min-h-[36px]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[54px] text-center font-bold">
                    {i.quantidade} {i.unidade}
                  </span>
                  <button
                    type="button"
                    onClick={() => ajustarInsumo(i.id, 1)}
                    className="btn-secondary px-2.5 min-h-[36px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteInsumo(i.id)}
                    className="btn-secondary px-2.5 min-h-[36px]"
                    style={{ color: "var(--error)" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function RoloCard({
  rolo,
  dragging,
  historicoAberto,
  onToggleHistorico,
  onDragStart,
  onDragEnd,
  onMove,
  onDelete,
}: {
  rolo: Rolo;
  dragging: boolean;
  historicoAberto: boolean;
  onToggleHistorico: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onMove: (para: RoloSituacao) => void;
  onDelete: () => void;
}) {
  const duracao = duracaoEntre(rolo.abertoEm, rolo.encerradoEm);
  const historico = rolo.historico ?? [];

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="rounded-lg p-3 space-y-2 text-xs cursor-grab active:cursor-grabbing border transition-opacity"
      style={{
        backgroundColor: "var(--surface-elevated)",
        borderColor: "var(--border)",
        opacity: dragging ? 0.5 : 1,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-1.5 min-w-0">
          <GripVertical
            className="h-4 w-4 shrink-0 mt-0.5"
            style={{ color: "var(--text-muted)" }}
          />
          <div className="min-w-0">
            <p className="font-bold text-sm truncate">
              {rolo.cor} · {rolo.material}
            </p>
            <p style={{ color: "var(--text-muted)" }} className="tabular-nums">
              {rolo.marca} · {formatBRL(rolo.precoCentavos)} /{" "}
              {rolo.pesoNominalG}g
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          style={{ color: "var(--error)" }}
          className="cursor-pointer shrink-0"
          aria-label="Excluir rolo"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Datas resumidas */}
      <div
        className="text-[11px] space-y-0.5 tabular-nums pl-5"
        style={{ color: "var(--text-muted)" }}
      >
        {rolo.abertoEm && (
          <p>Aberto em: {formatDataHora(rolo.abertoEm)}</p>
        )}
        {rolo.encerradoEm && (
          <p>
            Acabou em: {formatDataHora(rolo.encerradoEm)}
            {duracao ? ` (durou ${duracao})` : ""}
          </p>
        )}
        {!rolo.abertoEm && !rolo.encerradoEm && rolo.criadoEm && (
          <p>Cadastrado: {formatDataHora(rolo.criadoEm)}</p>
        )}
      </div>

      {/* Botão rápido + toggle histórico */}
      <div className="flex items-center gap-2">
        {rolo.situacao === "lacrado" && (
          <button
            type="button"
            onClick={() => onMove("aberto")}
            className="btn-secondary flex-1 text-[11px] min-h-[34px]"
          >
            Abrir para uso
          </button>
        )}
        {rolo.situacao === "aberto" && (
          <button
            type="button"
            onClick={() => onMove("acabado")}
            className="btn-secondary flex-1 text-[11px] min-h-[34px]"
          >
            <Check className="h-3.5 w-3.5" />
            Marcar acabado
          </button>
        )}
        <button
          type="button"
          onClick={onToggleHistorico}
          className="btn-secondary px-2.5 text-[11px] min-h-[34px]"
          title="Ver histórico de movimentações"
          aria-label="Histórico"
        >
          <History className="h-3.5 w-3.5" />
        </button>
      </div>

      {historicoAberto && (
        <div
          className="rounded-md border p-2 space-y-1 text-[10px] tabular-nums"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg)",
            color: "var(--text-muted)",
          }}
        >
          <p className="font-semibold uppercase" style={{ color: "var(--text)" }}>
            Histórico
          </p>
          {historico.length === 0 ? (
            <p>Sem movimentações registradas ainda.</p>
          ) : (
            historico.map((h, idx) => (
              <p key={idx}>
                {formatDataHora(h.dataHora)} —{" "}
                {h.de
                  ? `${LABEL_SITUACAO[h.de]} → ${LABEL_SITUACAO[h.para]}`
                  : `Cadastrado como ${LABEL_SITUACAO[h.para]}`}
              </p>
            ))
          )}
        </div>
      )}
    </div>
  );
}
