"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatBRL, parseNumberBR, type MarcaId } from "@gestao3d/core";
import {
  CheckCircle2,
  ClipboardList,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { useAppStore, type PedidoSituacao } from "@/lib/store";

const SITUACOES: { id: PedidoSituacao; label: string; cor: string }[] = [
  { id: "aguardando_sinal", label: "Aguardando sinal", cor: "#ffe600" },
  { id: "na_fila", label: "Na fila", cor: "#9aa6be" },
  { id: "imprimindo", label: "Imprimindo", cor: "#00aeef" },
  { id: "acabamento", label: "Acabamento", cor: "#a78bfa" },
  { id: "pronto", label: "Pronto", cor: "#80c342" },
  { id: "entregue", label: "Entregue", cor: "#34d399" },
  { id: "cancelado", label: "Cancelado", cor: "#ff7b72" },
];

const FLUXO: PedidoSituacao[] = [
  "aguardando_sinal",
  "na_fila",
  "imprimindo",
  "acabamento",
  "pronto",
  "entregue",
];

export default function PedidosPage() {
  const router = useRouter();
  const {
    pedidos,
    impressoras,
    marcaFilter,
    addPedido,
    updatePedido,
    deletePedido,
    addImpressao,
    addLancamento,
  } = useAppStore();

  const [filtro, setFiltro] = useState<"todos" | PedidoSituacao>("todos");
  const [clienteNome, setClienteNome] = useState("");
  const [produtoNome, setProdutoNome] = useState("");
  const [marcaId, setMarcaId] = useState<MarcaId>("creajoy");
  const [total, setTotal] = useState("");
  const [prazo, setPrazo] = useState("");

  const filtrados = useMemo(() => {
    return pedidos.filter((p) => {
      if (marcaFilter !== "todas" && p.marcaId !== marcaFilter) return false;
      if (filtro !== "todos" && p.situacao !== filtro) return false;
      return true;
    });
  }, [pedidos, marcaFilter, filtro]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteNome.trim() || !produtoNome.trim()) return;
    const totalCents = Math.max(0, Math.round(parseNumberBR(total) * 100));
    addPedido({
      orcamentoId: null,
      marcaId,
      clienteNome: clienteNome.trim(),
      produtoNome: produtoNome.trim(),
      unidades: 1,
      situacao: "aguardando_sinal",
      prazo: prazo || new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
      custoOrcadoCentavos: 0,
      totalCentavos: totalCents,
      sinalCentavos: Math.round(totalCents / 2),
    });
    setClienteNome("");
    setProdutoNome("");
    setTotal("");
    setPrazo("");
  }

  function avancarEtapa(id: string, atual: PedidoSituacao) {
    const idx = FLUXO.indexOf(atual);
    if (idx === -1 || idx >= FLUXO.length - 1) return;
    updatePedido(id, { situacao: FLUXO[idx + 1] });
  }

  function enviarParaProducao(pedidoId: string, descricao: string) {
    const impId = impressoras[0]?.id ?? "";
    addImpressao({
      pedidoId,
      impressoraId: impId,
      descricao,
      situacao: "planejada",
    });
    updatePedido(pedidoId, { situacao: "na_fila" });
    router.push("/producao");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Pedidos</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Acompanhe prazo, sinal, saldo e envie direto para a fila de produção.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card p-4 sm:p-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 sm:items-end">
        <input
          required
          className="input-field"
          placeholder="Cliente"
          value={clienteNome}
          onChange={(e) => setClienteNome(e.target.value)}
        />
        <input
          required
          className="input-field lg:col-span-2"
          placeholder="Produto"
          value={produtoNome}
          onChange={(e) => setProdutoNome(e.target.value)}
        />
        <select
          className="input-field"
          value={marcaId}
          onChange={(e) => setMarcaId(e.target.value as MarcaId)}
        >
          <option value="creajoy">Creajoy</option>
          <option value="pilab">Pi Lab</option>
        </select>
        <input
          inputMode="decimal"
          className="input-field tabular-nums"
          placeholder="Total (R$)"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
        <button type="submit" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Criar pedido
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFiltro("todos")}
          className="min-h-[36px] rounded-lg border px-3 text-xs font-semibold cursor-pointer"
          style={{
            borderColor: filtro === "todos" ? "var(--primary)" : "var(--border)",
            color: filtro === "todos" ? "var(--text)" : "var(--text-muted)",
            backgroundColor: "var(--surface)",
          }}
        >
          Todos
        </button>
        {SITUACOES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setFiltro(s.id)}
            className="min-h-[36px] rounded-lg border px-3 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: filtro === s.id ? "var(--primary)" : "var(--border)",
              color: filtro === s.id ? "var(--text)" : "var(--text-muted)",
              backgroundColor: "var(--surface)",
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {filtrados.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <ClipboardList className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhum pedido por aqui ainda</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Aprove um orçamento e clique em <strong>Converter em pedido</strong> ou crie manualmente acima.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((p) => {
            const sit = SITUACOES.find((s) => s.id === p.situacao) ?? SITUACOES[0]!;
            const saldo = Math.max(0, p.totalCentavos - p.sinalCentavos);
            return (
              <div key={p.id} className="card p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold tabular-nums" style={{ color: "var(--primary)" }}>
                        #{p.numero}
                      </span>
                      <span className="text-sm font-bold">{p.produtoNome}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${sit.cor} 18%, transparent)`,
                          color: sit.cor,
                        }}
                      >
                        {sit.label}
                      </span>
                    </div>
                    <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {p.marcaId === "creajoy" ? "Creajoy Lab" : "Pi Lab"} · {p.clienteNome} · Prazo:{" "}
                      {new Date(`${p.prazo}T12:00:00`).toLocaleDateString("pt-BR")}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-lg font-bold" style={{ color: "var(--primary)" }}>
                      {formatBRL(p.totalCentavos)}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Sinal {formatBRL(p.sinalCentavos)} {p.sinalPagoEm ? "✓" : ""} · Saldo {formatBRL(saldo)} {p.saldoPagoEm ? "✓" : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                  {!p.sinalPagoEm && (
                    <button
                      type="button"
                      onClick={() => {
                        const agora = new Date().toISOString();
                        updatePedido(p.id, {
                          sinalPagoEm: agora,
                          situacao:
                            p.situacao === "aguardando_sinal"
                              ? "na_fila"
                              : p.situacao,
                        });
                        if (p.sinalCentavos > 0) {
                          addLancamento({
                            tipo: "receita",
                            marcaId: p.marcaId,
                            categoriaId: "cat-vendas",
                            descricao: `Sinal pedido #${p.numero} — ${p.produtoNome}`,
                            valorCentavos: p.sinalCentavos,
                            competencia: agora.slice(0, 7),
                            vencimento: agora.slice(0, 10),
                            pagoEm: agora,
                            formaPagamento: "Pix",
                            pedidoId: p.id,
                          });
                        }
                      }}
                      className="btn-secondary text-xs min-h-[36px]"
                      style={{ color: "var(--success)" }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmar sinal
                    </button>
                  )}
                  {p.sinalPagoEm && !p.saldoPagoEm && (
                    <button
                      type="button"
                      onClick={() => {
                        const agora = new Date().toISOString();
                        updatePedido(p.id, { saldoPagoEm: agora });
                        if (saldo > 0) {
                          addLancamento({
                            tipo: "receita",
                            marcaId: p.marcaId,
                            categoriaId: "cat-vendas",
                            descricao: `Saldo pedido #${p.numero} — ${p.produtoNome}`,
                            valorCentavos: saldo,
                            competencia: agora.slice(0, 7),
                            vencimento: agora.slice(0, 10),
                            pagoEm: agora,
                            formaPagamento: "Pix",
                            pedidoId: p.id,
                          });
                        }
                      }}
                      className="btn-secondary text-xs min-h-[36px]"
                      style={{ color: "var(--success)" }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Receber saldo
                    </button>
                  )}
                  {p.situacao !== "entregue" && p.situacao !== "cancelado" && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          enviarParaProducao(p.id, `#${p.numero} — ${p.produtoNome}`)
                        }
                        className="btn-secondary text-xs min-h-[36px]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Enviar p/ Produção
                      </button>
                      <button
                        type="button"
                        onClick={() => avancarEtapa(p.id, p.situacao)}
                        className="btn-primary text-xs min-h-[36px]"
                      >
                        Avançar etapa
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePedido(p.id)}
                    className="btn-secondary text-xs min-h-[36px] ml-auto"
                    style={{ color: "var(--error)" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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
