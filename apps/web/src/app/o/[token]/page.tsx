"use client";

import React, { useEffect, use } from "react";
import { useSearchParams } from "next/navigation";
import { MARCAS, formatBRL } from "@gestao3d/core";
import { CheckCircle2, Printer } from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function PublicOrcamentoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const searchParams = useSearchParams();
  const { orcamentos, updateOrcamento, hydrated } = useAppStore();

  const orc = orcamentos.find((o) => o.token === token);

  useEffect(() => {
    if (hydrated && orc && searchParams.get("print") === "1") {
      const t = setTimeout(() => window.print(), 300);
      return () => clearTimeout(t);
    }
  }, [hydrated, orc, searchParams]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Carregando orçamento...
        </p>
      </div>
    );
  }

  if (!orc) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card max-w-md w-full p-8 text-center space-y-2">
          <h1 className="text-lg font-bold">Orçamento não encontrado</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Verifique se o link está correto ou se ainda está salvo neste navegador.
          </p>
        </div>
      </div>
    );
  }

  const marca = MARCAS.find((m) => m.id === orc.marcaId) ?? MARCAS[0];
  const validadeData = new Date(
    new Date(orc.criadoEm).getTime() + orc.validadeDias * 86400000,
  ).toLocaleDateString("pt-BR");

  return (
    <div
      className="min-h-screen px-4 py-10 print:bg-white print:text-black print:py-0"
      style={{ backgroundColor: "var(--bg)" }}
    >
      <div className="mx-auto max-w-xl space-y-4">
        <div className="flex justify-end print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary text-xs"
          >
            <Printer className="h-4 w-4" />
            Salvar como PDF / Imprimir
          </button>
        </div>

        <article className="card p-6 sm:p-8 space-y-6 print:border-0 print:shadow-none print:bg-white print:text-black">
          <header
            className="flex items-start justify-between border-b pb-4"
            style={{ borderColor: "var(--border)" }}
          >
            <div>
              <p
                className="text-lg font-bold"
                style={{ color: marca.corPrimaria }}
              >
                {marca.nome}
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {marca.subtitulo}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-xs font-semibold">Orçamento #{orc.numero}</p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Válido até {validadeData}
              </p>
            </div>
          </header>

          <section className="space-y-1">
            {orc.clienteNome && (
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Para: <strong style={{ color: "var(--text)" }}>{orc.clienteNome}</strong>
              </p>
            )}
            <h1 className="text-xl font-bold">{orc.produtoNome}</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Quantidade: {orc.unidades} {orc.unidades === 1 ? "unidade" : "unidades"}
            </p>
            {orc.observacoes && (
              <p className="text-sm pt-2">{orc.observacoes}</p>
            )}
          </section>

          <section
            className="rounded-lg p-5 text-center space-y-1"
            style={{
              backgroundColor: "var(--surface-elevated)",
              border: "1px solid var(--border)",
            }}
          >
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
              Valor total
            </p>
            <p
              className="text-4xl font-bold tabular-nums"
              style={{ color: marca.corPrimaria }}
            >
              {formatBRL(orc.precoCentavos)}
            </p>
            {orc.unidades > 1 && (
              <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                {formatBRL(Math.round(orc.precoCentavos / orc.unidades))} por unidade
              </p>
            )}
          </section>

          {orc.situacao === "aprovado" ? (
            <div
              className="rounded-lg p-4 flex items-center justify-center gap-2 text-sm font-semibold"
              style={{
                backgroundColor: "color-mix(in srgb, var(--success) 15%, transparent)",
                color: "var(--success)",
              }}
            >
              <CheckCircle2 className="h-5 w-5" />
              Orçamento aprovado! Obrigado.
            </div>
          ) : (
            <div className="print:hidden">
              <button
                type="button"
                onClick={() => updateOrcamento(orc.id, { situacao: "aprovado" })}
                className="btn-primary w-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Aprovar orçamento
              </button>
            </div>
          )}

          <footer
            className="border-t pt-4 text-[11px] text-center"
            style={{
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {marca.nome} · Peças produzidas em impressão 3D sob encomenda.
          </footer>
        </article>
      </div>
    </div>
  );
}
