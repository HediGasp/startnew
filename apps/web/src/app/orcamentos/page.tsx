"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatBRL,
  formatDuracao,
  formatGramas,
} from "@gestao3d/core";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Printer,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  useAppStore,
  type MotivoRecusa,
  type OrcamentoSituacao,
} from "@/lib/store";

const SITUACAO_LABELS: Record<OrcamentoSituacao, { label: string; color: string }> = {
  rascunho: { label: "Rascunho", color: "#9aa6be" },
  enviado: { label: "Enviado", color: "#00aeef" },
  aprovado: { label: "Aprovado", color: "#80c342" },
  recusado: { label: "Recusado", color: "#ff7b72" },
  vencido: { label: "Vencido", color: "#ffe600" },
};

const MOTIVOS: { id: MotivoRecusa; label: string }[] = [
  { id: "preco", label: "Preço" },
  { id: "prazo", label: "Prazo" },
  { id: "sumiu", label: "Sumiu" },
  { id: "outro", label: "Outro" },
];

export default function OrcamentosPage() {
  const router = useRouter();
  const {
    orcamentos,
    canais,
    marcaFilter,
    updateOrcamento,
    duplicateOrcamento,
    deleteOrcamento,
    converterOrcamentoEmPedido,
  } = useAppStore();

  const [filtroSituacao, setFiltroSituacao] = useState<"todas" | OrcamentoSituacao>("todas");
  const [recusandoId, setRecusandoId] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    return orcamentos.filter((o) => {
      if (marcaFilter !== "todas" && o.marcaId !== marcaFilter) return false;
      if (filtroSituacao !== "todas" && o.situacao !== filtroSituacao) return false;
      return true;
    });
  }, [orcamentos, marcaFilter, filtroSituacao]);

  async function copiarLink(id: string, token: string) {
    const url = `${window.location.origin}/o/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiadoId(id);
      setTimeout(() => setCopiadoId(null), 1800);
    } catch {
      // ignora
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Orçamentos</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Preços congelados no momento da criação. Gere link público ou imprima em PDF.
          </p>
        </div>
        <Link href="/" className="btn-primary text-xs">
          + Novo pela calculadora
        </Link>
      </div>

      {/* Filtros por situação */}
      <div className="flex flex-wrap gap-2">
        {(["todas", "rascunho", "enviado", "aprovado", "recusado", "vencido"] as const).map(
          (sit) => {
            const active = filtroSituacao === sit;
            return (
              <button
                key={sit}
                type="button"
                onClick={() => setFiltroSituacao(sit)}
                className="min-h-[38px] rounded-lg border px-3 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: active ? "var(--primary)" : "var(--border)",
                  backgroundColor: active
                    ? "color-mix(in srgb, var(--primary) 16%, transparent)"
                    : "var(--surface)",
                  color: active ? "var(--text)" : "var(--text-muted)",
                }}
              >
                {sit === "todas" ? "Todos" : SITUACAO_LABELS[sit].label}
              </button>
            );
          },
        )}
      </div>

      {filtrados.length === 0 ? (
        <div className="card p-10 text-center space-y-3">
          <FileText className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhum orçamento por aqui ainda</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Preencha a calculadora e clique em <strong>Gerar orçamento</strong> para salvar com preço congelado.
          </p>
          <Link href="/" className="btn-primary text-xs inline-flex">
            Ir para a Calculadora
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((orc) => {
            const sit = SITUACAO_LABELS[orc.situacao];
            const canalNome =
              canais.find((c) => c.id === orc.canalId)?.nome ?? orc.canalId;
            return (
              <div key={orc.id} className="card p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold tabular-nums" style={{ color: "var(--primary)" }}>
                        #{orc.numero}
                      </span>
                      <span className="text-sm font-bold">{orc.produtoNome}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${sit.color} 18%, transparent)`,
                          color: sit.color,
                        }}
                      >
                        {sit.label}
                        {orc.motivoRecusa ? ` (${orc.motivoRecusa})` : ""}
                      </span>
                    </div>
                    <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {orc.marcaId === "creajoy" ? "Creajoy Lab" : "Pi Lab"} ·{" "}
                      {orc.clienteNome || "Sem cliente"} · {canalNome} ·{" "}
                      {formatGramas(orc.pesoTotalMg)} · {formatDuracao(orc.tempoTotalS)}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-lg font-bold" style={{ color: "var(--primary)" }}>
                      {formatBRL(orc.precoCentavos)}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Custo: {formatBRL(orc.custoCentavos)}
                    </p>
                  </div>
                </div>

                {/* Ações */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                  <Link
                    href={`/o/${orc.token}`}
                    target="_blank"
                    className="btn-secondary text-xs min-h-[36px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir link / PDF
                  </Link>
                  <button
                    type="button"
                    onClick={() => copiarLink(orc.id, orc.token)}
                    className="btn-secondary text-xs min-h-[36px]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiadoId === orc.id ? "Link copiado!" : "Copiar link"}
                  </button>
                  <Link
                    href={`/o/${orc.token}?print=1`}
                    target="_blank"
                    className="btn-secondary text-xs min-h-[36px]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Imprimir PDF
                  </Link>

                  {orc.situacao === "rascunho" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrcamento(orc.id, {
                          situacao: "enviado",
                          enviadoEm: new Date().toISOString(),
                        })
                      }
                      className="btn-secondary text-xs min-h-[36px]"
                      style={{ color: "var(--primary)" }}
                    >
                      Marcar enviado
                    </button>
                  )}

                  {(orc.situacao === "rascunho" || orc.situacao === "enviado") && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          updateOrcamento(orc.id, { situacao: "aprovado" })
                        }
                        className="btn-secondary text-xs min-h-[36px]"
                        style={{ color: "var(--success)" }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Aprovar
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecusandoId(orc.id)}
                        className="btn-secondary text-xs min-h-[36px]"
                        style={{ color: "var(--error)" }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Recusar
                      </button>
                    </>
                  )}

                  {orc.situacao === "aprovado" && (
                    <button
                      type="button"
                      onClick={() => {
                        converterOrcamentoEmPedido(orc.id);
                        router.push("/pedidos");
                      }}
                      className="btn-primary text-xs min-h-[36px]"
                    >
                      Converter em pedido
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => duplicateOrcamento(orc.id)}
                    className="btn-secondary text-xs min-h-[36px]"
                  >
                    Duplicar
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteOrcamento(orc.id)}
                    className="btn-secondary text-xs min-h-[36px] ml-auto"
                    style={{ color: "var(--error)" }}
                    aria-label="Excluir orçamento"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {recusandoId === orc.id && (
                  <div
                    className="rounded-lg border p-3 flex flex-wrap items-center gap-2"
                    style={{
                      borderColor: "var(--error)",
                      backgroundColor: "color-mix(in srgb, var(--error) 8%, transparent)",
                    }}
                  >
                    <span className="text-xs font-medium">Motivo da recusa:</span>
                    {MOTIVOS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          updateOrcamento(orc.id, {
                            situacao: "recusado",
                            motivoRecusa: m.id,
                          });
                          setRecusandoId(null);
                        }}
                        className="btn-secondary text-xs min-h-[34px]"
                      >
                        {m.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setRecusandoId(null)}
                      className="text-xs underline ml-2 cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
