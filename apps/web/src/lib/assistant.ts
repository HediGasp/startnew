import { formatBRL } from "@gestao3d/core";
import { getSql } from "@gestao3d/db";
import { ensureCoreTablesAndSeedUsers } from "@/lib/auth";
import { getSecretValue, type SecretKeyName } from "@/lib/secrets";

const STATE_KEY = "app_state_v2";

export type IaProvedor = "openai" | "google" | "anthropic";

export interface AppStateSnapshot {
  orcamentos?: Array<{
    numero?: number;
    situacao?: string;
    produtoNome?: string;
    clienteNome?: string;
    precoCentavos?: number;
  }>;
  pedidos?: Array<{
    numero?: number;
    situacao?: string;
    prazo?: string;
    produtoNome?: string;
    clienteNome?: string;
    totalCentavos?: number;
  }>;
  impressoes?: Array<{
    descricao?: string;
    situacao?: string;
  }>;
  rolos?: Array<{
    material?: string;
    cor?: string;
    situacao?: string;
  }>;
  insumos?: Array<{
    nome?: string;
    quantidade?: number;
    minimo?: number;
    unidade?: string;
  }>;
  lancamentos?: Array<{
    tipo?: string;
    competencia?: string;
    pagoEm?: string | null;
    valorCentavos?: number;
    descricao?: string;
  }>;
  iaConfig?: {
    provedor?: IaProvedor;
    modelo?: string;
    tetoMensalCentavos?: number;
    gastoAtualCentavos?: number;
  };
  iaLogs?: Array<{
    id: string;
    dataHora: string;
    origem: "telegram" | "app";
    comando: string;
    resumo: string;
    tokens: number;
    custoCentavos: number;
    desfeito: boolean;
  }>;
}

const PROVIDER_SECRET_MAP: Record<IaProvedor, SecretKeyName> = {
  openai: "openai_api_key",
  google: "google_api_key",
  anthropic: "anthropic_api_key",
};

const DEFAULT_MODEL_MAP: Record<IaProvedor, string> = {
  openai: "gpt-4o-mini",
  google: "gemini-2.0-flash",
  anthropic: "claude-3-5-haiku-latest",
};

// Estimativa conservadora em centavos de BRL por 1.000 tokens (câmbio ~R$ 6,00)
const COST_PER_1K_TOKENS_CENTAVOS: Record<IaProvedor, number> = {
  openai: 1, // gpt-4o-mini é fração de centavo por 1k tokens
  google: 1, // gemini flash
  anthropic: 2, // claude haiku
};

export async function loadAppState(): Promise<AppStateSnapshot> {
  if (!process.env.DATABASE_URL) return {};
  await ensureCoreTablesAndSeedUsers();
  const sql = getSql();
  const rows = await sql<{ valor_json: AppStateSnapshot }[]>`
    SELECT valor_json
    FROM configuracoes
    WHERE chave = ${STATE_KEY}
    LIMIT 1
  `;
  return rows[0]?.valor_json ?? {};
}

export async function logAssistantAction(entry: {
  origem: "telegram" | "app";
  comando: string;
  resumo: string;
  tokens: number;
  custoCentavos: number;
}): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  try {
    await ensureCoreTablesAndSeedUsers();
    const sql = getSql();
    await sql`
      INSERT INTO ia_logs (origem, comando, resumo, tokens, custo)
      VALUES (
        ${entry.origem},
        ${entry.comando.slice(0, 200)},
        ${entry.resumo.slice(0, 1000)},
        ${Math.max(0, Math.round(entry.tokens))},
        ${Math.max(0, Math.round(entry.custoCentavos))}
      )
    `;

    if (entry.custoCentavos > 0) {
      const rows = await sql<{ valor_json: AppStateSnapshot }[]>`
        SELECT valor_json FROM configuracoes WHERE chave = ${STATE_KEY} LIMIT 1
      `;
      const current = rows[0]?.valor_json;
      if (current && typeof current === "object") {
        const prevGasto = Number(current.iaConfig?.gastoAtualCentavos ?? 0);
        const updated: AppStateSnapshot = {
          ...current,
          iaConfig: {
            ...current.iaConfig,
            gastoAtualCentavos: prevGasto + Math.round(entry.custoCentavos),
          },
        };
        await sql`
          UPDATE configuracoes
          SET valor_json = ${JSON.stringify(updated)}::jsonb,
              atualizado_em = now()
          WHERE chave = ${STATE_KEY}
        `;
      }
    }
  } catch (err) {
    console.error("[assistant] erro ao registrar ia_log:", err);
  }
}

export function runFixedCommand(
  rawCmd: string,
  state: AppStateSnapshot,
): string | null {
  const cmd = rawCmd.trim().toLowerCase().split(/\s+/)[0]?.split("@")[0] ?? "";
  const mesAtual = new Date().toISOString().slice(0, 7);
  const hoje = new Date().toISOString().slice(0, 10);

  const orcamentos = state.orcamentos ?? [];
  const pedidos = state.pedidos ?? [];
  const impressoes = state.impressoes ?? [];
  const lancamentos = state.lancamentos ?? [];

  if (cmd === "/start" || cmd === "/ajuda" || cmd === "/help") {
    return [
      "Assistente Gestão 3D Prints pronto!",
      "",
      "Comandos fixos (0 tokens):",
      "• /hoje — resumo geral do dia",
      "• /fila — fila de impressão ativa",
      "• /caixa — entradas, saídas e resultado do mês",
      "• /atrasados — pedidos fora do prazo",
      "",
      "Você também pode enviar perguntas em texto livre (usa a IA configurada).",
    ].join("\n");
  }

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
    return `Resumo de hoje (0 tokens):\n• ${ativos} pedido(s) ativo(s)\n• ${imprimindo} impressão(ões) em andamento\n• ${emAberto} orçamento(s) em aberto`;
  }

  if (cmd === "/fila") {
    const fila = impressoes.filter(
      (j) => j.situacao === "planejada" || j.situacao === "imprimindo",
    );
    if (fila.length === 0) return "Fila livre no momento.";
    return (
      `Fila (${fila.length}):\n` +
      fila.map((f) => `• ${f.descricao ?? "Sem título"} [${f.situacao}]`).join("\n")
    );
  }

  if (cmd === "/caixa") {
    const doMes = lancamentos.filter(
      (l) => l.competencia === mesAtual && Boolean(l.pagoEm),
    );
    const ent = doMes
      .filter((l) => l.tipo === "receita")
      .reduce((acc, item) => acc + (item.valorCentavos ?? 0), 0);
    const sai = doMes
      .filter((l) => l.tipo === "despesa")
      .reduce((acc, item) => acc + (item.valorCentavos ?? 0), 0);
    return `Caixa ${mesAtual} (0 tokens):\n• Entradas: ${formatBRL(ent)}\n• Saídas: ${formatBRL(sai)}\n• Resultado: ${formatBRL(ent - sai)}`;
  }

  if (cmd === "/atrasados") {
    const atrasados = pedidos.filter(
      (p) =>
        p.situacao !== "entregue" &&
        p.situacao !== "cancelado" &&
        Boolean(p.prazo) &&
        String(p.prazo) < hoje,
    );
    if (atrasados.length === 0) return "Nenhum pedido atrasado! Tudo em dia.";
    return (
      `Atrasados (${atrasados.length}):\n` +
      atrasados
        .map(
          (p) =>
            `• #${p.numero ?? "?"} ${p.produtoNome ?? "Item"} (prazo: ${p.prazo})`,
        )
        .join("\n")
    );
  }

  return null;
}

function buildContextSummary(state: AppStateSnapshot): string {
  const mesAtual = new Date().toISOString().slice(0, 7);
  const hoje = new Date().toISOString().slice(0, 10);

  const orcamentosAbertos = (state.orcamentos ?? []).filter(
    (o) => o.situacao === "rascunho" || o.situacao === "enviado",
  );
  const pedidosAtivos = (state.pedidos ?? []).filter(
    (p) => p.situacao !== "entregue" && p.situacao !== "cancelado",
  );
  const fila = (state.impressoes ?? []).filter(
    (j) => j.situacao === "planejada" || j.situacao === "imprimindo",
  );
  const doMes = (state.lancamentos ?? []).filter(
    (l) => l.competencia === mesAtual && Boolean(l.pagoEm),
  );
  const ent = doMes
    .filter((l) => l.tipo === "receita")
    .reduce((a, b) => a + (b.valorCentavos ?? 0), 0);
  const sai = doMes
    .filter((l) => l.tipo === "despesa")
    .reduce((a, b) => a + (b.valorCentavos ?? 0), 0);
  const insumosBaixos = (state.insumos ?? []).filter(
    (i) => (i.quantidade ?? 0) <= (i.minimo ?? 0),
  );
  const rolosAbertos = (state.rolos ?? []).filter((r) => r.situacao === "aberto");

  return JSON.stringify({
    dataHoje: hoje,
    mesAtual,
    orcamentosAbertosCount: orcamentosAbertos.length,
    orcamentosAbertos: orcamentosAbertos.slice(0, 10),
    pedidosAtivosCount: pedidosAtivos.length,
    pedidosAtivos: pedidosAtivos.slice(0, 15),
    filaImpressao: fila.slice(0, 15),
    caixaMesPago: {
      entradas: formatBRL(ent),
      saidas: formatBRL(sai),
      resultado: formatBRL(ent - sai),
    },
    rolosAbertosCount: rolosAbertos.length,
    insumosBaixos: insumosBaixos.slice(0, 10),
  });
}

export interface AssistantReplyResult {
  reply: string;
  mode: "fixed" | "ai" | "blocked";
  tokens: number;
  custoCentavos: number;
  provedor?: string;
  modelo?: string;
}

export async function processAssistantMessage(params: {
  text: string;
  origem: "telegram" | "app";
  stateOverride?: AppStateSnapshot;
}): Promise<AssistantReplyResult> {
  const text = params.text.trim();
  if (!text) {
    return {
      reply: "Envie um comando (/hoje, /fila, /caixa, /atrasados) ou uma pergunta.",
      mode: "blocked",
      tokens: 0,
      custoCentavos: 0,
    };
  }

  const state = params.stateOverride ?? (await loadAppState());

  // 1. Comandos fixos sempre rodam sem gastar tokens
  const fixedReply = runFixedCommand(text, state);
  if (fixedReply !== null) {
    await logAssistantAction({
      origem: params.origem,
      comando: text,
      resumo: fixedReply.replace(/\n+/g, " | "),
      tokens: 0,
      custoCentavos: 0,
    });
    return {
      reply: fixedReply,
      mode: "fixed",
      tokens: 0,
      custoCentavos: 0,
    };
  }

  // 2. Mensagem livre -> chama o provedor de IA configurado
  const provedor: IaProvedor = state.iaConfig?.provedor ?? "openai";
  const modelo = (state.iaConfig?.modelo?.trim() || DEFAULT_MODEL_MAP[provedor]);
  const tetoCentavos = Number(state.iaConfig?.tetoMensalCentavos ?? 3000);
  const gastoAtual = Number(state.iaConfig?.gastoAtualCentavos ?? 0);

  if (tetoCentavos > 0 && gastoAtual >= tetoCentavos) {
    return {
      reply: `Limite mensal de IA atingido (${formatBRL(gastoAtual)} / ${formatBRL(tetoCentavos)}). Os comandos fixos (/hoje, /fila, /caixa, /atrasados) continuam funcionando normalmente.`,
      mode: "blocked",
      tokens: 0,
      custoCentavos: 0,
      provedor,
      modelo,
    };
  }

  const secretKey = PROVIDER_SECRET_MAP[provedor];
  const { value: apiKey } = await getSecretValue(secretKey);

  if (!apiKey) {
    return {
      reply: `Chave de API do provedor ${provedor.toUpperCase()} ainda não configurada. Adicione em Assistente → Credenciais ou nas variáveis de ambiente.`,
      mode: "blocked",
      tokens: 0,
      custoCentavos: 0,
      provedor,
      modelo,
    };
  }

  const systemPrompt = [
    "Você é o assistente operacional do negócio 'Gestão 3D Prints'.",
    "Responda sempre em português do Brasil, de forma objetiva, clara e útil.",
    "Você tem acesso SOMENTE a este resumo de leitura do banco de dados (não tem acesso a SQL livre, arquivos ou chaves):",
    buildContextSummary(state),
    "Se o usuário pedir uma alteração em dinheiro ou exclusão, explique que por segurança essa ação deve ser feita no app (ou após confirmação).",
  ].join("\n");

  let replyText = "";
  let totalTokens = 0;

  try {
    if (provedor === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelo,
          temperature: 0.3,
          max_tokens: 500,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: text },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `OpenAI HTTP ${res.status}`);
      }
      replyText = data?.choices?.[0]?.message?.content?.trim() || "Sem resposta.";
      totalTokens = Number(data?.usage?.total_tokens ?? 0);
    } else if (provedor === "google") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
      }
      replyText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? "")
          .join("")
          .trim() || "Sem resposta.";
      totalTokens = Number(data?.usageMetadata?.totalTokenCount ?? 0);
    } else {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: modelo,
          max_tokens: 500,
          system: systemPrompt,
          messages: [{ role: "user", content: text }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `Anthropic HTTP ${res.status}`);
      }
      replyText =
        data?.content
          ?.map((c: { text?: string }) => c.text ?? "")
          .join("")
          .trim() || "Sem resposta.";
      totalTokens =
        Number(data?.usage?.input_tokens ?? 0) +
        Number(data?.usage?.output_tokens ?? 0);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro ao consultar provedor de IA.";
    return {
      reply: `Falha ao chamar ${provedor.toUpperCase()} (${modelo}): ${msg}`,
      mode: "blocked",
      tokens: 0,
      custoCentavos: 0,
      provedor,
      modelo,
    };
  }

  const custoCentavos =
    totalTokens > 0
      ? Math.max(1, Math.ceil((totalTokens / 1000) * COST_PER_1K_TOKENS_CENTAVOS[provedor]))
      : 0;

  if (tetoCentavos > 0 && gastoAtual + custoCentavos >= tetoCentavos * 0.8) {
    replyText += `\n\n⚠️ Aviso: consumo de IA passou de 80% do teto mensal (${formatBRL(gastoAtual + custoCentavos)} / ${formatBRL(tetoCentavos)}).`;
  }

  await logAssistantAction({
    origem: params.origem,
    comando: text,
    resumo: replyText.replace(/\n+/g, " | ").slice(0, 260),
    tokens: totalTokens,
    custoCentavos,
  });

  return {
    reply: replyText,
    mode: "ai",
    tokens: totalTokens,
    custoCentavos,
    provedor,
    modelo,
  };
}

// --- Helpers Telegram Bot API ---

export async function telegramApiCall<T = unknown>(
  botToken: string,
  method: string,
  body?: Record<string, unknown>,
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const url = `https://api.telegram.org/bot${botToken}/${method}`;
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return (await res.json()) as { ok: boolean; result?: T; description?: string };
}

export async function sendTelegramMessage(
  botToken: string,
  chatId: string | number,
  text: string,
): Promise<boolean> {
  try {
    const res = await telegramApiCall(botToken, "sendMessage", {
      chat_id: chatId,
      text: text.slice(0, 4000),
    });
    return res.ok;
  } catch (err) {
    console.error("[telegram] erro ao enviar mensagem:", err);
    return false;
  }
}
