"use client";

import React, { useMemo, useState } from "react";
import { formatBRL } from "@gestao3d/core";
import {
  Bot,
  RotateCcw,
  Send,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function AssistentePage() {
  const {
    iaConfig,
    iaLogs,
    pedidos,
    impressoes,
    orcamentos,
    lancamentos,
    addIaLog,
    toggleDesfazerIaLog,
  } = useAppStore();

  const [respostaComando, setRespostaComando] = useState<string | null>(null);

  const pctGasto = useMemo(() => {
    if (iaConfig.tetoMensalCentavos <= 0) return 0;
    return Math.min(
      100,
      (iaConfig.gastoAtualCentavos / iaConfig.tetoMensalCentavos) * 100,
    );
  }, [iaConfig]);

  function rodarComandoFixo(cmd: "/hoje" | "/fila" | "/caixa" | "/atrasados") {
    const mesAtual = new Date().toISOString().slice(0, 7);
    const hoje = new Date().toISOString().slice(0, 10);
    let texto = "";

    if (cmd === "/hoje") {
      const emAberto = orcamentos.filter(
        (o) => o.situacao === "rascunho" || o.situacao === "enviado",
      ).length;
      const ativos = pedidos.filter(
        (p) => p.situacao !== "entregue" && p.situacao !== "cancelado",
      ).length;
      const imprimindo = impressoes.filter(
        (j) => j.situacao === "imprimindo",
      ).length;
      texto = `Resumo de hoje (sem IA): ${ativos} pedido(s) ativo(s), ${imprimindo} imprimindo agora e ${emAberto} orçamento(s) em aberto.`;
    } else if (cmd === "/fila") {
      const fila = impressoes.filter(
        (j) => j.situacao === "planejada" || j.situacao === "imprimindo",
      );
      texto =
        fila.length === 0
          ? "Fila livre no momento."
          : `Fila (${fila.length}): ` +
            fila.map((f) => `${f.descricao} [${f.situacao}]`).join(" · ");
    } else if (cmd === "/caixa") {
      const doMes = lancamentos.filter(
        (l) => l.competencia === mesAtual && l.pagoEm,
      );
      const ent = doMes
        .filter((l) => l.tipo === "receita")
        .reduce((a, b) => a + b.valorCentavos, 0);
      const sai = doMes
        .filter((l) => l.tipo === "despesa")
        .reduce((a, b) => a + b.valorCentavos, 0);
      texto = `Caixa ${mesAtual} (sem IA): Entradas ${formatBRL(ent)} · Saídas ${formatBRL(sai)} · Resultado ${formatBRL(ent - sai)}.`;
    } else {
      const atrasados = pedidos.filter(
        (p) =>
          p.situacao !== "entregue" &&
          p.situacao !== "cancelado" &&
          p.prazo < hoje,
      );
      texto =
        atrasados.length === 0
          ? "Nenhum pedido atrasado! Tudo em dia."
          : `Atrasados (${atrasados.length}): ` +
            atrasados.map((p) => `#${p.numero} ${p.produtoNome}`).join(" · ");
    }

    setRespostaComando(texto);
    addIaLog({
      origem: "app",
      comando: cmd,
      resumo: texto,
      tokens: 0,
      custoCentavos: 0,
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Assistente no Telegram</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Comandos fixos respondem sem gastar tokens. Alterações em dinheiro ou exclusões exigem botão de confirmação.
        </p>
      </div>

      {/* Status + Teto de tokens */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4" style={{ color: "var(--primary)" }} />
              <h2 className="text-sm font-bold">Consumo mensal de IA</h2>
            </div>
            <span className="text-xs font-semibold tabular-nums">
              {iaConfig.provedor.toUpperCase()} · {iaConfig.modelo}
            </span>
          </div>
          <div className="flex justify-between text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            <span>Gasto: {formatBRL(iaConfig.gastoAtualCentavos)}</span>
            <span>Teto: {formatBRL(iaConfig.tetoMensalCentavos)}</span>
          </div>
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--surface-elevated)" }}
          >
            <div
              className="h-full transition-all"
              style={{
                width: `${pctGasto}%`,
                backgroundColor:
                  pctGasto >= 100
                    ? "var(--error)"
                    : pctGasto >= 80
                      ? "var(--warning)"
                      : "var(--primary)",
              }}
            />
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Aviso em 80% e corte automático da IA em 100% (comandos fixos continuam funcionando).
          </p>
        </div>

        <div className="card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: "var(--success)" }} />
            <h2 className="text-sm font-bold">Regras de segurança ativas</h2>
          </div>
          <ul className="text-xs space-y-1 list-disc pl-4" style={{ color: "var(--text-muted)" }}>
            <li>Webhook valida secret token + ID do grupo + 2 IDs autorizados.</li>
            <li>Sem SQL livre, sem acesso a arquivos nem leitura de chaves.</li>
            <li>Dinheiro e arquivamento exigem botão inline com expiração.</li>
            <li>Endpoint pronto: <code>/api/telegram/webhook</code></li>
          </ul>
        </div>
      </div>

      {/* Testar comandos fixos sem IA */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            Testar comandos fixos (0 tokens)
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["/hoje", "/fila", "/caixa", "/atrasados"] as const).map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => rodarComandoFixo(cmd)}
              className="btn-secondary text-xs min-h-[38px]"
            >
              <Send className="h-3.5 w-3.5" />
              {cmd}
            </button>
          ))}
        </div>
        {respostaComando && (
          <div
            className="rounded-lg border p-3 text-xs leading-relaxed"
            style={{
              borderColor: "var(--primary)",
              backgroundColor: "color-mix(in srgb, var(--primary) 10%, var(--bg))",
            }}
          >
            {respostaComando}
          </div>
        )}
      </section>

      {/* Histórico de ações */}
      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Histórico de ações
        </h2>
        {iaLogs.length === 0 ? (
          <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>
            Nenhuma ação registrada ainda. Teste um comando fixo acima!
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: "var(--border)" }}>
            {iaLogs.map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <p className={log.desfeito ? "line-through opacity-60" : ""}>
                    <strong style={{ color: "var(--primary)" }}>{log.comando}</strong>{" "}
                    — {log.resumo}
                  </p>
                  <p className="text-[10px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                    {new Date(log.dataHora).toLocaleString("pt-BR")} · {log.origem} ·{" "}
                    {log.tokens} tokens ({formatBRL(log.custoCentavos)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleDesfazerIaLog(log.id)}
                  className="btn-secondary text-[11px] min-h-[32px]"
                >
                  <RotateCcw className="h-3 w-3" />
                  {log.desfeito ? "Restaurar" : "Marcar desfeito"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
