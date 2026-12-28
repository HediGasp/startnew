"use client";

import React, { useEffect, useMemo, useState } from "react";
import { formatBRL, parseNumberBR } from "@gestao3d/core";
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

type SecretKeyName =
  | "openai_api_key"
  | "google_api_key"
  | "anthropic_api_key"
  | "telegram_bot_token"
  | "telegram_webhook_secret"
  | "telegram_group_id"
  | "telegram_allowed_user_ids";

interface SecretStatus {
  key: SecretKeyName;
  configured: boolean;
  source: "env" | "db" | "none";
  hint: string;
}

interface ConfigResponse {
  ok: boolean;
  webhookUrl: string;
  dbConnected: boolean;
  hasEncryptionKey: boolean;
  secrets: Record<SecretKeyName, SecretStatus>;
}

const PROVIDER_META = {
  openai: {
    label: "OpenAI",
    secretKey: "openai_api_key" as SecretKeyName,
    placeholder: "sk-...",
    defaultModel: "gpt-4o-mini",
  },
  google: {
    label: "Google (Gemini)",
    secretKey: "google_api_key" as SecretKeyName,
    placeholder: "AIza...",
    defaultModel: "gemini-2.0-flash",
  },
  anthropic: {
    label: "Anthropic (Claude)",
    secretKey: "anthropic_api_key" as SecretKeyName,
    placeholder: "sk-ant-...",
    defaultModel: "claude-3-5-haiku-latest",
  },
};

function generateSecret(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function StatusBadge({ status }: { status?: SecretStatus }) {
  if (!status || !status.configured) {
    return (
      <span
        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
        style={{
          backgroundColor: "var(--surface-elevated)",
          color: "var(--text-muted)",
        }}
      >
        Pendente
      </span>
    );
  }
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
      style={{
        backgroundColor: "color-mix(in srgb, var(--success) 16%, transparent)",
        color: "var(--success)",
      }}
    >
      {status.source === "env" ? `Env (${status.hint})` : `Salvo (${status.hint})`}
    </span>
  );
}

export default function AssistentePage() {
  const {
    iaConfig,
    iaLogs,
    pedidos,
    impressoes,
    orcamentos,
    lancamentos,
    rolos,
    insumos,
    setIaConfig,
    addIaLog,
    toggleDesfazerIaLog,
  } = useAppStore();

  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingCreds, setSavingCreds] = useState(false);
  const [credsFeedback, setCredsFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Campos de credenciais (sempre começam vazios — nunca retornam segredo puro do servidor)
  const [aiApiKey, setAiApiKey] = useState("");
  const [botToken, setBotToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [groupId, setGroupId] = useState("");
  const [allowedUserIds, setAllowedUserIds] = useState("");
  const [webhookUrlInput, setWebhookUrlInput] = useState("");
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Status do webhook
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [webhookFeedback, setWebhookFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Modelo e teto
  const [modeloInput, setModeloInput] = useState(iaConfig.modelo);
  const [tetoInput, setTetoInput] = useState(
    (iaConfig.tetoMensalCentavos / 100).toFixed(2).replace(".", ","),
  );

  // Teste de comandos e chat IA
  const [respostaComando, setRespostaComando] = useState<string | null>(null);
  const [perguntaIa, setPerguntaIa] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatReply, setChatReply] = useState<{
    text: string;
    meta: string;
  } | null>(null);

  const meta = PROVIDER_META[iaConfig.provedor];

  useEffect(() => {
    setModeloInput(iaConfig.modelo);
    setTetoInput((iaConfig.tetoMensalCentavos / 100).toFixed(2).replace(".", ","));
  }, [iaConfig.modelo, iaConfig.tetoMensalCentavos]);

  async function carregarConfig() {
    setLoadingConfig(true);
    try {
      const res = await fetch("/api/assistant/config", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as ConfigResponse;
      if (data.ok) {
        setConfig(data);
        setWebhookUrlInput((prev) => prev || data.webhookUrl);
      }
    } catch {
      // mantém estado local se offline
    } finally {
      setLoadingConfig(false);
    }
  }

  useEffect(() => {
    carregarConfig();
  }, []);

  const pctGasto = useMemo(() => {
    if (iaConfig.tetoMensalCentavos <= 0) return 0;
    return Math.min(
      100,
      (iaConfig.gastoAtualCentavos / iaConfig.tetoMensalCentavos) * 100,
    );
  }, [iaConfig]);

  async function salvarCredenciais(e: React.FormEvent) {
    e.preventDefault();
    setCredsFeedback(null);

    const payload: Record<string, string> = {};
    if (aiApiKey.trim()) payload[meta.secretKey] = aiApiKey.trim();
    if (botToken.trim()) payload.telegram_bot_token = botToken.trim();
    if (webhookSecret.trim()) payload.telegram_webhook_secret = webhookSecret.trim();
    if (groupId.trim()) payload.telegram_group_id = groupId.trim();
    if (allowedUserIds.trim()) {
      payload.telegram_allowed_user_ids = allowedUserIds.trim();
    }

    if (Object.keys(payload).length === 0) {
      setCredsFeedback({
        type: "error",
        text: "Preencha pelo menos um campo para salvar.",
      });
      return;
    }

    setSavingCreds(true);
    try {
      const res = await fetch("/api/assistant/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secrets: payload }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCredsFeedback({
          type: "error",
          text: data.error || "Não foi possível salvar as credenciais.",
        });
        return;
      }
      setConfig((prev) =>
        prev
          ? { ...prev, secrets: data.secrets, webhookUrl: data.webhookUrl }
          : data,
      );
      setAiApiKey("");
      setBotToken("");
      setWebhookSecret("");
      setGroupId("");
      setAllowedUserIds("");
      setCredsFeedback({
        type: "ok",
        text: "Credenciais salvas com criptografia AES-256-GCM no banco!",
      });
    } catch {
      setCredsFeedback({
        type: "error",
        text: "Erro de rede ao salvar credenciais.",
      });
    } finally {
      setSavingCreds(false);
    }
  }

  async function removerSegredo(key: SecretKeyName) {
    setCredsFeedback(null);
    try {
      const res = await fetch(`/api/assistant/config?key=${encodeURIComponent(key)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setConfig((prev) => (prev ? { ...prev, secrets: data.secrets } : prev));
        setCredsFeedback({ type: "ok", text: "Credencial removida do banco." });
      }
    } catch {
      setCredsFeedback({ type: "error", text: "Erro ao remover credencial." });
    }
  }

  async function ativarWebhook() {
    setWebhookBusy(true);
    setWebhookFeedback(null);
    try {
      const res = await fetch("/api/assistant/telegram/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl: webhookUrlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setWebhookFeedback({
          type: "error",
          text: data.error || "Falha ao ativar webhook.",
        });
        return;
      }
      const botUser = data.bot?.username ? `@${data.bot.username}` : "Bot";
      setWebhookFeedback({
        type: "ok",
        text: `${botUser} conectado! Webhook ativo em ${data.webhookUrl}`,
      });
    } catch {
      setWebhookFeedback({
        type: "error",
        text: "Erro de rede ao conectar com o Telegram.",
      });
    } finally {
      setWebhookBusy(false);
    }
  }

  async function verificarWebhook() {
    setWebhookBusy(true);
    setWebhookFeedback(null);
    try {
      const res = await fetch("/api/assistant/telegram/setup", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setWebhookFeedback({
          type: "error",
          text: data.error || "Falha ao verificar status.",
        });
        return;
      }
      const whUrl = data.webhook?.url || "(nenhum webhook registrado)";
      const pendentes = data.webhook?.pending_update_count ?? 0;
      const erro = data.webhook?.last_error_message
        ? ` · Último erro: ${data.webhook.last_error_message}`
        : "";
      setWebhookFeedback({
        type: data.webhook?.url ? "ok" : "error",
        text: `Bot: @${data.bot?.username ?? "?"} · Webhook: ${whUrl} · Pendentes: ${pendentes}${erro}`,
      });
    } catch {
      setWebhookFeedback({
        type: "error",
        text: "Erro de rede ao verificar webhook.",
      });
    } finally {
      setWebhookBusy(false);
    }
  }

  function copiarWebhook() {
    if (!webhookUrlInput) return;
    navigator.clipboard.writeText(webhookUrlInput);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 1800);
  }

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

  async function enviarPerguntaIa(e: React.FormEvent) {
    e.preventDefault();
    const texto = perguntaIa.trim();
    if (!texto || chatLoading) return;

    setChatLoading(true);
    setChatReply(null);
    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: texto,
          state: {
            orcamentos,
            pedidos,
            impressoes,
            rolos,
            insumos,
            lancamentos,
            iaConfig,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setChatReply({
          text: data.error || "Não foi possível consultar o assistente.",
          meta: "Erro",
        });
        return;
      }

      setChatReply({
        text: data.reply,
        meta:
          data.mode === "fixed"
            ? "Comando fixo · 0 tokens"
            : data.mode === "ai"
              ? `${String(data.provedor ?? iaConfig.provedor).toUpperCase()} · ${data.modelo ?? iaConfig.modelo} · ${data.tokens} tokens (${formatBRL(data.custoCentavos ?? 0)})`
              : "Bloqueado / pendente de configuração",
      });

      addIaLog({
        origem: "app",
        comando: texto,
        resumo: String(data.reply ?? "").slice(0, 220),
        tokens: Number(data.tokens ?? 0),
        custoCentavos: Number(data.custoCentavos ?? 0),
      });
      if (data.custoCentavos > 0) {
        setIaConfig({
          gastoAtualCentavos:
            iaConfig.gastoAtualCentavos + Number(data.custoCentavos),
        });
      }
      setPerguntaIa("");
    } catch {
      setChatReply({
        text: "Erro de rede ao enviar pergunta.",
        meta: "Erro",
      });
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Assistente no Telegram</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Configure suas credenciais (cifradas no banco ou via variáveis de ambiente), ative o webhook e teste tudo por aqui.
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
          <div
            className="flex justify-between text-xs tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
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
          <ul
            className="text-xs space-y-1 list-disc pl-4"
            style={{ color: "var(--text-muted)" }}
          >
            <li>Webhook valida secret token + ID do grupo + IDs autorizados.</li>
            <li>Chaves salvas pela tela são cifradas com AES-256-GCM e nunca retornam em texto puro.</li>
            <li>Sem SQL livre, sem acesso a arquivos nem leitura de segredos pela IA.</li>
            <li>
              Endpoint pronto: <code>/api/telegram/webhook</code>
            </li>
          </ul>
        </div>
      </div>

      {/* Credenciais & Configuração */}
      <form onSubmit={salvarCredenciais} className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" style={{ color: "var(--primary)" }} />
            <h2
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--text-muted)" }}
            >
              Credenciais &amp; Configuração da IA e Telegram
            </h2>
          </div>
          {loadingConfig && (
            <span className="text-[11px] flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="h-3 w-3 animate-spin" /> Carregando status...
            </span>
          )}
        </div>

        {config && !config.dbConnected && (
          <div
            className="rounded-lg border p-3 text-xs"
            style={{
              borderColor: "var(--warning)",
              backgroundColor: "color-mix(in srgb, var(--warning) 10%, var(--bg))",
            }}
          >
            Banco de dados (<code>DATABASE_URL</code>) não detectado neste ambiente. Para salvar chaves pela tela, conecte o Postgres no EasyPanel ou preencha as variáveis no <code>.env</code>.
          </div>
        )}

        {/* Provedor / Modelo / Teto */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Provedor de IA
            </label>
            <select
              className="input-field"
              value={iaConfig.provedor}
              onChange={(e) => {
                const novo = e.target.value as "openai" | "google" | "anthropic";
                setIaConfig({
                  provedor: novo,
                  modelo: PROVIDER_META[novo].defaultModel,
                });
              }}
            >
              <option value="openai">OpenAI</option>
              <option value="google">Google (Gemini)</option>
              <option value="anthropic">Anthropic (Claude)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Modelo
            </label>
            <input
              className="input-field"
              value={modeloInput}
              onChange={(e) => setModeloInput(e.target.value)}
              onBlur={() => setIaConfig({ modelo: modeloInput.trim() || meta.defaultModel })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Teto mensal IA (R$)
            </label>
            <input
              inputMode="decimal"
              className="input-field tabular-nums"
              value={tetoInput}
              onChange={(e) => setTetoInput(e.target.value)}
              onBlur={() =>
                setIaConfig({
                  tetoMensalCentavos: Math.max(
                    0,
                    Math.round(parseNumberBR(tetoInput) * 100),
                  ),
                })
              }
            />
          </div>
        </div>

        {/* Chaves */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs" style={{ color: "var(--text-muted)" }}>
                API Key ({meta.label})
              </label>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={config?.secrets[meta.secretKey]} />
                {config?.secrets[meta.secretKey]?.source === "db" && (
                  <button
                    type="button"
                    onClick={() => removerSegredo(meta.secretKey)}
                    title="Remover chave salva no banco"
                    className="opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" style={{ color: "var(--error)" }} />
                  </button>
                )}
              </div>
            </div>
            <input
              type="password"
              autoComplete="off"
              className="input-field"
              placeholder={
                config?.secrets[meta.secretKey]?.configured
                  ? "Já configurada (digite para substituir)"
                  : meta.placeholder
              }
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs" style={{ color: "var(--text-muted)" }}>
                Token do Bot Telegram (@BotFather)
              </label>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={config?.secrets.telegram_bot_token} />
                {config?.secrets.telegram_bot_token?.source === "db" && (
                  <button
                    type="button"
                    onClick={() => removerSegredo("telegram_bot_token")}
                    title="Remover token salvo no banco"
                    className="opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" style={{ color: "var(--error)" }} />
                  </button>
                )}
              </div>
            </div>
            <input
              type="password"
              autoComplete="off"
              className="input-field"
              placeholder={
                config?.secrets.telegram_bot_token?.configured
                  ? "Já configurado (digite para substituir)"
                  : "123456789:ABCdef..."
              }
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs" style={{ color: "var(--text-muted)" }}>
                Webhook Secret
              </label>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={config?.secrets.telegram_webhook_secret} />
                {config?.secrets.telegram_webhook_secret?.source === "db" && (
                  <button
                    type="button"
                    onClick={() => removerSegredo("telegram_webhook_secret")}
                    title="Remover secret salvo no banco"
                    className="opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" style={{ color: "var(--error)" }} />
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                autoComplete="off"
                className="input-field flex-1"
                placeholder={
                  config?.secrets.telegram_webhook_secret?.configured
                    ? "Já configurado (digite para substituir)"
                    : "Clique em Gerar ou digite"
                }
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setWebhookSecret(generateSecret())}
                className="btn-secondary text-xs shrink-0"
              >
                Gerar
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs" style={{ color: "var(--text-muted)" }}>
                ID do Grupo do Telegram
              </label>
              <StatusBadge status={config?.secrets.telegram_group_id} />
            </div>
            <input
              className="input-field tabular-nums"
              placeholder="-1001234567890"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs" style={{ color: "var(--text-muted)" }}>
                IDs de Usuário Autorizados (separados por vírgula)
              </label>
              <StatusBadge status={config?.secrets.telegram_allowed_user_ids} />
            </div>
            <input
              className="input-field tabular-nums"
              placeholder="123456789, 987654321"
              value={allowedUserIds}
              onChange={(e) => setAllowedUserIds(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={savingCreds}
            className="btn-primary text-xs"
          >
            {savingCreds ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Salvar credenciais
              </>
            )}
          </button>
          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Variáveis de ambiente do EasyPanel têm prioridade automática sobre as salvas aqui.
          </span>
        </div>

        {credsFeedback && (
          <div
            className="rounded-lg border p-2.5 text-xs"
            style={{
              borderColor:
                credsFeedback.type === "ok" ? "var(--success)" : "var(--error)",
              backgroundColor:
                credsFeedback.type === "ok"
                  ? "color-mix(in srgb, var(--success) 10%, var(--bg))"
                  : "color-mix(in srgb, var(--error) 10%, var(--bg))",
            }}
          >
            {credsFeedback.text}
          </div>
        )}
      </form>

      {/* Ativar Webhook no Telegram */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Webhook do Telegram
          </h2>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input-field flex-1 font-mono text-xs"
            value={webhookUrlInput}
            onChange={(e) => setWebhookUrlInput(e.target.value)}
            placeholder="https://seu-dominio.com/api/telegram/webhook"
          />
          <button
            type="button"
            onClick={copiarWebhook}
            className="btn-secondary text-xs shrink-0"
          >
            {copiedWebhook ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copiar URL
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={webhookBusy}
            onClick={ativarWebhook}
            className="btn-primary text-xs"
          >
            {webhookBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Ativar Webhook no Telegram
          </button>
          <button
            type="button"
            disabled={webhookBusy}
            onClick={verificarWebhook}
            className="btn-secondary text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Verificar Status
          </button>
        </div>

        {webhookFeedback && (
          <div
            className="rounded-lg border p-2.5 text-xs"
            style={{
              borderColor:
                webhookFeedback.type === "ok" ? "var(--success)" : "var(--error)",
              backgroundColor:
                webhookFeedback.type === "ok"
                  ? "color-mix(in srgb, var(--success) 10%, var(--bg))"
                  : "color-mix(in srgb, var(--error) 10%, var(--bg))",
            }}
          >
            {webhookFeedback.text}
          </div>
        )}
      </section>

      {/* Testar comandos fixos sem IA */}
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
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

      {/* Testar Assistente com IA */}
      <form onSubmit={enviarPerguntaIa} className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: "var(--primary)" }} />
          <h2
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Testar Assistente (IA real)
          </h2>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input-field flex-1"
            placeholder="Ex: quais pedidos estão atrasados ou qual meu saldo do mês?"
            value={perguntaIa}
            onChange={(e) => setPerguntaIa(e.target.value)}
          />
          <button
            type="submit"
            disabled={chatLoading || !perguntaIa.trim()}
            className="btn-primary text-xs shrink-0"
          >
            {chatLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Pensando...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" /> Perguntar
              </>
            )}
          </button>
        </div>
        {chatReply && (
          <div
            className="rounded-lg border p-3 text-xs leading-relaxed space-y-1.5"
            style={{
              borderColor: "var(--primary)",
              backgroundColor: "color-mix(in srgb, var(--primary) 8%, var(--bg))",
            }}
          >
            <p className="whitespace-pre-wrap">{chatReply.text}</p>
            <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              {chatReply.meta}
            </p>
          </div>
        )}
      </form>

      {/* Histórico de ações */}
      <section className="card p-4 sm:p-5 space-y-3">
        <h2
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--text-muted)" }}
        >
          Histórico de ações
        </h2>
        {iaLogs.length === 0 ? (
          <p
            className="text-xs py-4 text-center"
            style={{ color: "var(--text-muted)" }}
          >
            Nenhuma ação registrada ainda. Teste um comando fixo ou faça uma pergunta acima!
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
                  <p
                    className="text-[10px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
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
