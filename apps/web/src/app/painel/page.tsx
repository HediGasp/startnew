"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { formatBRL, parseNumberBR } from "@gestao3d/core";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Target,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function PainelPage() {
  const {
    orcamentos,
    pedidos,
    impressoes,
    rolos,
    insumos,
    lancamentos,
    meiLimiteAnualCentavos,
    metas,
    marcaFilter,
    updateMeta,
  } = useAppStore();

  const mesAtual = new Date().toISOString().slice(0, 7);
  const anoAtual = mesAtual.slice(0, 4);

  const orcFiltrados = useMemo(
    () =>
      marcaFilter === "todas"
        ? orcamentos
        : orcamentos.filter((o) => o.marcaId === marcaFilter),
    [orcamentos, marcaFilter],
  );

  const pedidosFiltrados = useMemo(
    () =>
      marcaFilter === "todas"
        ? pedidos
        : pedidos.filter((p) => p.marcaId === marcaFilter),
    [pedidos, marcaFilter],
  );

  const indicadores = useMemo(() => {
    const decididos = orcFiltrados.filter(
      (o) =>
        o.situacao === "aprovado" ||
        o.situacao === "recusado" ||
        o.situacao === "vencido",
    );
    const aprovados = decididos.filter((o) => o.situacao === "aprovado");
    const taxaFechamentoPct =
      decididos.length > 0 ? (aprovados.length / decididos.length) * 100 : 0;

    const doMes = lancamentos.filter((l) => {
      if (l.competencia !== mesAtual || !l.pagoEm) return false;
      if (marcaFilter !== "todas" && l.marcaId && l.marcaId !== marcaFilter) {
        return false;
      }
      return true;
    });
    const entradas = doMes
      .filter((l) => l.tipo === "receita")
      .reduce((a, b) => a + b.valorCentavos, 0);
    const saidas = doMes
      .filter((l) => l.tipo === "despesa")
      .reduce((a, b) => a + b.valorCentavos, 0);

    const ticketMedioCentavos =
      pedidosFiltrados.length > 0
        ? Math.round(
            pedidosFiltrados.reduce((a, b) => a + b.totalCentavos, 0) /
              pedidosFiltrados.length,
          )
        : 0;

    const finalizadas = impressoes.filter(
      (j) => j.situacao === "concluida" || j.situacao === "falhou",
    );
    const falhas = finalizadas.filter((j) => j.situacao === "falhou");
    const taxaFalhaPct =
      finalizadas.length > 0 ? (falhas.length / finalizadas.length) * 100 : 0;

    const naFila = impressoes.filter(
      (j) => j.situacao === "planejada" || j.situacao === "imprimindo",
    ).length;

    return {
      taxaFechamentoPct,
      decididosCount: decididos.length,
      lucroMesCentavos: entradas - saidas,
      ticketMedioCentavos,
      taxaFalhaPct,
      naFila,
    };
  }, [orcFiltrados, pedidosFiltrados, impressoes, lancamentos, mesAtual, marcaFilter]);

  // Regras de alerta puras (PRD seção 11 — zero custo de IA)
  const alertas = useMemo(() => {
    const lista: { tipo: "alerta" | "ok"; titulo: string; detalhe: string; href: string }[] = [];
    const agoraMs = Date.now();

    const semRetorno = orcFiltrados.filter((o) => {
      if (o.situacao !== "enviado" || !o.enviadoEm) return false;
      return agoraMs - new Date(o.enviadoEm).getTime() >= 2 * 86_400_000;
    });
    if (semRetorno.length > 0) {
      lista.push({
        tipo: "alerta",
        titulo: `${semRetorno.length} orçamento(s) sem retorno há 2+ dias`,
        detalhe: "Envie uma mensagem de acompanhamento para aumentar o fechamento.",
        href: "/orcamentos",
      });
    }

    const limiteFalhasPct =
      (metas.find((m) => m.indicador === "limite_falhas")?.valorAlvo ?? 1000) /
      100;
    if (indicadores.taxaFalhaPct > limiteFalhasPct) {
      lista.push({
        tipo: "alerta",
        titulo: `Falhas em ${indicadores.taxaFalhaPct.toFixed(1)}% (acima de ${limiteFalhasPct}%)`,
        detalhe: "Revise temperatura, aderência da mesa e material na fila de produção.",
        href: "/producao",
      });
    }

    const insumosBaixos = insumos.filter((i) => i.quantidade <= i.minimo);
    if (insumosBaixos.length > 0) {
      lista.push({
        tipo: "alerta",
        titulo: `${insumosBaixos.length} insumo(s) no mínimo ou abaixo`,
        detalhe: insumosBaixos.map((i) => i.nome).join(", "),
        href: "/estoque",
      });
    }

    const abertosSemReserva = rolos
      .filter((r) => r.situacao === "aberto")
      .filter(
        (ab) =>
          !rolos.some(
            (lac) =>
              lac.situacao === "lacrado" &&
              lac.material === ab.material &&
              lac.cor.toLowerCase() === ab.cor.toLowerCase(),
          ),
      );
    if (abertosSemReserva.length > 0) {
      lista.push({
        tipo: "alerta",
        titulo: `${abertosSemReserva.length} cor(es) em uso sem rolo lacrado de reserva`,
        detalhe: abertosSemReserva.map((r) => `${r.cor} (${r.material})`).join(", "),
        href: "/estoque",
      });
    }

    const fatMeiAno = lancamentos
      .filter(
        (l) =>
          l.tipo === "receita" &&
          l.pagoEm &&
          l.competencia.startsWith(anoAtual),
      )
      .reduce((a, b) => a + b.valorCentavos, 0);
    if (
      meiLimiteAnualCentavos > 0 &&
      fatMeiAno / meiLimiteAnualCentavos >= 0.8
    ) {
      lista.push({
        tipo: "alerta",
        titulo: "Faturamento MEI acima de 80% do limite anual",
        detalhe: "Converse com o contador sobre planejamento.",
        href: "/financeiro",
      });
    }

    return lista;
  }, [orcFiltrados, indicadores.taxaFalhaPct, insumos, rolos, lancamentos, anoAtual, meiLimiteAnualCentavos, metas]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Painel, metas e alertas</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Indicadores calculados direto dos seus registros (zero custo de IA). Os primeiros 60 dias formam sua linha de base.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label="Lucro do mês"
          value={formatBRL(indicadores.lucroMesCentavos)}
          color={indicadores.lucroMesCentavos >= 0 ? "var(--success)" : "var(--error)"}
        />
        <KpiCard
          label="Taxa de fechamento"
          value={`${indicadores.taxaFechamentoPct.toFixed(0)}%`}
          sub={`${indicadores.decididosCount} decidido(s)`}
          color="var(--primary)"
        />
        <KpiCard
          label="Ticket médio"
          value={formatBRL(indicadores.ticketMedioCentavos)}
          color="var(--text)"
        />
        <KpiCard
          label="Fila de produção"
          value={String(indicadores.naFila)}
          sub="impressão(ões)"
          color="var(--primary)"
        />
        <KpiCard
          label="Taxa de falhas"
          value={`${indicadores.taxaFalhaPct.toFixed(1)}%`}
          color={indicadores.taxaFalhaPct > 10 ? "var(--error)" : "var(--success)"}
        />
      </div>

      {/* Alertas automáticos */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" style={{ color: "var(--warning)" }} />
          <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            Alertas automáticos ({alertas.length})
          </h2>
        </div>

        {alertas.length === 0 ? (
          <div className="flex items-center gap-2 text-xs py-2" style={{ color: "var(--success)" }}>
            <CheckCircle2 className="h-4 w-4" />
            Tudo em ordem por enquanto!
          </div>
        ) : (
          <div className="space-y-2">
            {alertas.map((a, idx) => (
              <Link
                key={idx}
                href={a.href}
                className="block rounded-lg border p-3 transition-colors"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--surface-elevated)",
                }}
              >
                <p className="text-sm font-semibold">{a.titulo}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {a.detalhe}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Metas */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            Metas (editáveis)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {metas.map((m) => (
            <div
              key={m.id}
              className="rounded-lg p-3 space-y-1.5"
              style={{ backgroundColor: "var(--surface-elevated)" }}
            >
              <label className="block text-xs font-medium">{m.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  className="input-field tabular-nums min-h-[38px]"
                  defaultValue={
                    m.unidade === "brl"
                      ? (m.valorAlvo / 100).toFixed(2).replace(".", ",")
                      : String(m.valorAlvo / 100)
                  }
                  onBlur={(e) => {
                    const num = Math.max(0, parseNumberBR(e.target.value));
                    updateMeta(m.id, Math.round(num * 100));
                  }}
                />
                <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                  {m.unidade === "brl" ? "R$" : "%"}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
          <BarChart3 className="h-3.5 w-3.5" />
          Deixe em 0 enquanto ainda estiver formando sua linha de base nos primeiros 60 dias.
        </div>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color: string;
}) {
  return (
    <div className="card p-4 space-y-1">
      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
        {label}
      </p>
      <p className="text-xl font-bold tabular-nums" style={{ color }}>
        {value}
      </p>
      {sub && (
        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          {sub}
        </p>
      )}
    </div>
  );
}
