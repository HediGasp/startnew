"use client";

import React, { useMemo, useState } from "react";
import { formatBRL, parseNumberBR, type MarcaId } from "@gestao3d/core";
import {
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

const FORMAS = ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro", "Boleto", "Marketplace"];

export default function FinanceiroPage() {
  const {
    lancamentos,
    categorias,
    marcaFilter,
    meiLimiteAnualCentavos,
    addLancamento,
    updateLancamento,
    deleteLancamento,
    setMeiLimiteAnualCentavos,
  } = useAppStore();

  const mesAtual = new Date().toISOString().slice(0, 7);
  const anoAtual = mesAtual.slice(0, 4);

  const [mes, setMes] = useState(mesAtual);
  const [filtro, setFiltro] = useState<"todos" | "receita" | "despesa" | "pendente">("todos");

  // Form
  const [tipo, setTipo] = useState<"receita" | "despesa">("despesa");
  const [marcaId, setMarcaId] = useState<"" | MarcaId>("");
  const [categoriaId, setCategoriaId] = useState("cat-filamento");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [vencimento, setVencimento] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [formaPagamento, setFormaPagamento] = useState("Pix");
  const [jaPago, setJaPago] = useState(true);

  const categoriasFiltradas = useMemo(
    () => categorias.filter((c) => c.tipo === tipo),
    [categorias, tipo],
  );

  // Lançamentos do mês (respeitando seletor global de marca)
  const doMes = useMemo(() => {
    return lancamentos.filter((l) => {
      if (l.competencia !== mes) return false;
      if (marcaFilter !== "todas" && l.marcaId && l.marcaId !== marcaFilter) {
        return false;
      }
      if (marcaFilter !== "todas" && !l.marcaId && l.tipo === "receita") {
        return false;
      }
      return true;
    });
  }, [lancamentos, mes, marcaFilter]);

  const visiveis = useMemo(() => {
    return doMes.filter((l) => {
      if (filtro === "receita") return l.tipo === "receita";
      if (filtro === "despesa") return l.tipo === "despesa";
      if (filtro === "pendente") return !l.pagoEm;
      return true;
    });
  }, [doMes, filtro]);

  const resumo = useMemo(() => {
    let entradasPagas = 0;
    let saidasPagas = 0;
    let aReceber = 0;
    let aPagar = 0;

    for (const l of doMes) {
      if (l.tipo === "receita") {
        if (l.pagoEm) entradasPagas += l.valorCentavos;
        else aReceber += l.valorCentavos;
      } else {
        if (l.pagoEm) saidasPagas += l.valorCentavos;
        else aPagar += l.valorCentavos;
      }
    }

    return {
      entradasPagas,
      saidasPagas,
      resultado: entradasPagas - saidasPagas,
      aReceber,
      aPagar,
    };
  }, [doMes]);

  // Painel MEI: sempre soma as duas marcas no ano (conforme PRD seção 4)
  const faturamentoMeiAno = useMemo(() => {
    return lancamentos
      .filter(
        (l) =>
          l.tipo === "receita" &&
          l.pagoEm &&
          l.competencia.startsWith(anoAtual),
      )
      .reduce((acc, l) => acc + l.valorCentavos, 0);
  }, [lancamentos, anoAtual]);

  const meiPct =
    meiLimiteAnualCentavos > 0
      ? Math.min(100, (faturamentoMeiAno / meiLimiteAnualCentavos) * 100)
      : 0;

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const valCents = Math.round(parseNumberBR(valor) * 100);
    if (!descricao.trim() || valCents <= 0) return;

    addLancamento({
      tipo,
      marcaId: marcaId || null,
      categoriaId,
      descricao: descricao.trim(),
      valorCentavos: valCents,
      competencia: vencimento.slice(0, 7) || mes,
      vencimento,
      pagoEm: jaPago ? new Date().toISOString() : null,
      formaPagamento,
      pedidoId: null,
    });

    setDescricao("");
    setValor("");
  }

  function handleExportCsv() {
    const header = [
      "Data",
      "Tipo",
      "Marca",
      "Categoria",
      "Descricao",
      "Forma",
      "Status",
      "Valor (R$)",
    ];
    const rows = visiveis.map((l) => {
      const cat = categorias.find((c) => c.id === l.categoriaId)?.nome ?? "";
      const marca =
        l.marcaId === "creajoy"
          ? "Creajoy Lab"
          : l.marcaId === "pilab"
            ? "Pi Lab"
            : "Comum";
      return [
        l.vencimento,
        l.tipo,
        marca,
        cat,
        `"${l.descricao.replace(/"/g, '""')}"`,
        l.formaPagamento,
        l.pagoEm ? "Pago" : "Pendente",
        (l.valorCentavos / 100).toFixed(2).replace(".", ","),
      ].join(";");
    });
    const csv = [header.join(";"), ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financeiro-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Financeiro</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Caixa, a pagar, a receber, resultado mensal e acompanhamento do limite MEI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            className="input-field w-auto min-h-[38px]"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
          />
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary text-xs min-h-[38px]"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Resumo do mês */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4 space-y-1">
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Entradas (pagas)
          </p>
          <p className="text-xl font-bold tabular-nums" style={{ color: "var(--success)" }}>
            {formatBRL(resumo.entradasPagas)}
          </p>
        </div>
        <div className="card p-4 space-y-1">
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Saídas (pagas)
          </p>
          <p className="text-xl font-bold tabular-nums" style={{ color: "var(--error)" }}>
            {formatBRL(resumo.saidasPagas)}
          </p>
        </div>
        <div className="card p-4 space-y-1">
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Resultado do mês
          </p>
          <p
            className="text-xl font-bold tabular-nums"
            style={{
              color: resumo.resultado >= 0 ? "var(--primary)" : "var(--error)",
            }}
          >
            {formatBRL(resumo.resultado)}
          </p>
        </div>
        <div className="card p-4 space-y-1">
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            A receber / A pagar
          </p>
          <p className="text-xs font-semibold tabular-nums pt-1">
            <span style={{ color: "var(--success)" }}>{formatBRL(resumo.aReceber)}</span>
            {" / "}
            <span style={{ color: "var(--warning)" }}>{formatBRL(resumo.aPagar)}</span>
          </p>
        </div>
      </div>

      {/* Painel MEI */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Painel MEI — {anoAtual} (Creajoy + Pi Lab)</h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Soma automática de todas as receitas recebidas no ano. Confira o limite vigente com seu contador.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span style={{ color: "var(--text-muted)" }}>Limite anual (R$):</span>
            <input
              type="text"
              inputMode="decimal"
              className="input-field w-28 min-h-[34px] tabular-nums"
              defaultValue={(meiLimiteAnualCentavos / 100)
                .toFixed(2)
                .replace(".", ",")}
              onBlur={(e) => {
                const cents = Math.round(parseNumberBR(e.target.value) * 100);
                if (cents > 0) setMeiLimiteAnualCentavos(cents);
              }}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs tabular-nums">
            <span>
              Acumulado: <strong>{formatBRL(faturamentoMeiAno)}</strong>
            </span>
            <span>
              {meiPct.toFixed(1)}% de {formatBRL(meiLimiteAnualCentavos)}
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--surface-elevated)" }}
          >
            <div
              className="h-full transition-all"
              style={{
                width: `${meiPct}%`,
                backgroundColor:
                  meiPct >= 90
                    ? "var(--error)"
                    : meiPct >= 75
                      ? "var(--warning)"
                      : "var(--success)",
              }}
            />
          </div>
        </div>
      </section>

      {/* Novo lançamento */}
      <form onSubmit={handleAdd} className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Novo lançamento
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            className="input-field"
            value={tipo}
            onChange={(e) => {
              const t = e.target.value as "receita" | "despesa";
              setTipo(t);
              setCategoriaId(t === "receita" ? "cat-vendas" : "cat-filamento");
            }}
          >
            <option value="despesa">Despesa</option>
            <option value="receita">Receita</option>
          </select>
          <select
            className="input-field"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          >
            {categoriasFiltradas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={marcaId}
            onChange={(e) => setMarcaId(e.target.value as "" | MarcaId)}
          >
            <option value="">Comum / Sem marca</option>
            <option value="creajoy">Creajoy Lab</option>
            <option value="pilab">Pi Lab</option>
          </select>
          <input
            required
            className="input-field lg:col-span-2"
            placeholder="Descrição. Ex.: Rolo PLA Preto"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
          <input
            required
            inputMode="decimal"
            className="input-field tabular-nums"
            placeholder="Valor (R$)"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            className="input-field w-auto min-h-[38px]"
            value={vencimento}
            onChange={(e) => setVencimento(e.target.value)}
          />
          <select
            className="input-field w-auto min-h-[38px]"
            value={formaPagamento}
            onChange={(e) => setFormaPagamento(e.target.value)}
          >
            {FORMAS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={jaPago}
              onChange={(e) => setJaPago(e.target.checked)}
            />
            Já pago / recebido
          </label>
          <button type="submit" className="btn-primary text-xs ml-auto">
            <Plus className="h-4 w-4" /> Lançar
          </button>
        </div>
      </form>

      {/* Filtros e lista */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "todos", label: "Todos" },
            { id: "receita", label: "Receitas" },
            { id: "despesa", label: "Despesas" },
            { id: "pendente", label: "Pendentes" },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltro(f.id)}
            className="min-h-[36px] rounded-lg border px-3 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: filtro === f.id ? "var(--primary)" : "var(--border)",
              color: filtro === f.id ? "var(--text)" : "var(--text-muted)",
              backgroundColor: "var(--surface)",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <Wallet className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhum lançamento neste mês</p>
        </div>
      ) : (
        <div className="space-y-2">
          {visiveis.map((l) => {
            const cat = categorias.find((c) => c.id === l.categoriaId)?.nome ?? "";
            const marcaLabel =
              l.marcaId === "creajoy"
                ? "Creajoy"
                : l.marcaId === "pilab"
                  ? "Pi Lab"
                  : "Comum";
            return (
              <div
                key={l.id}
                className="card p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{l.descricao}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: l.pagoEm
                          ? "color-mix(in srgb, var(--success) 16%, transparent)"
                          : "color-mix(in srgb, var(--warning) 18%, transparent)",
                        color: l.pagoEm ? "var(--success)" : "var(--warning)",
                      }}
                    >
                      {l.pagoEm ? "Pago" : "Pendente"}
                    </span>
                  </div>
                  <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                    {cat} · {marcaLabel} · {l.formaPagamento} ·{" "}
                    {new Date(`${l.vencimento}T12:00:00`).toLocaleDateString("pt-BR")}
                  </p>
                </div>

                <div className="flex items-center gap-2 tabular-nums">
                  <span
                    className="text-sm font-bold"
                    style={{
                      color:
                        l.tipo === "receita" ? "var(--success)" : "var(--error)",
                    }}
                  >
                    {l.tipo === "receita" ? "+" : "-"} {formatBRL(l.valorCentavos)}
                  </span>
                  {!l.pagoEm && (
                    <button
                      type="button"
                      onClick={() =>
                        updateLancamento(l.id, { pagoEm: new Date().toISOString() })
                      }
                      className="btn-secondary text-xs min-h-[34px]"
                      style={{ color: "var(--success)" }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Baixar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteLancamento(l.id)}
                    className="btn-secondary px-2.5 min-h-[34px]"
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
