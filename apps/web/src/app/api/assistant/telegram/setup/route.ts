import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { telegramApiCall } from "@/lib/assistant";
import { getSecretValue } from "@/lib/secrets";

function resolveWebhookUrl(request: Request, overrideUrl?: string): string {
  if (overrideUrl && overrideUrl.trim().startsWith("https://")) {
    return overrideUrl.trim();
  }
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    return `${envUrl.replace(/\/+$/, "")}/api/telegram/webhook`;
  }
  const url = new URL(request.url);
  return `${url.origin}/api/telegram/webhook`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const { value: botToken } = await getSecretValue("telegram_bot_token");
  if (!botToken) {
    return NextResponse.json(
      { ok: false, error: "Token do bot do Telegram não configurado." },
      { status: 400 },
    );
  }

  try {
    const [me, webhookInfo] = await Promise.all([
      telegramApiCall<{ username?: string; first_name?: string }>(botToken, "getMe"),
      telegramApiCall<{
        url?: string;
        pending_update_count?: number;
        last_error_message?: string;
        last_error_date?: number;
      }>(botToken, "getWebhookInfo"),
    ]);

    if (!me.ok) {
      return NextResponse.json(
        { ok: false, error: me.description || "Token do Telegram inválido." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      bot: me.result,
      webhook: webhookInfo.result,
    });
  } catch (err) {
    console.error("[api/assistant/telegram/setup GET] erro:", err);
    return NextResponse.json(
      { ok: false, error: "Falha ao consultar API do Telegram." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: { webhookUrl?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { value: botToken } = await getSecretValue("telegram_bot_token");
  const { value: webhookSecret } = await getSecretValue("telegram_webhook_secret");

  if (!botToken) {
    return NextResponse.json(
      { ok: false, error: "Configure o Token do Bot do Telegram antes de ativar o webhook." },
      { status: 400 },
    );
  }
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "Configure o Webhook Secret antes de ativar o webhook." },
      { status: 400 },
    );
  }

  const webhookUrl = resolveWebhookUrl(request, body.webhookUrl);
  if (!webhookUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        ok: false,
        error: `O Telegram exige URL HTTPS pública para webhook (atual: ${webhookUrl}). Defina APP_URL com seu domínio HTTPS ou informe a URL abaixo.`,
      },
      { status: 400 },
    );
  }

  try {
    const me = await telegramApiCall<{ username?: string; first_name?: string }>(
      botToken,
      "getMe",
    );
    if (!me.ok) {
      return NextResponse.json(
        { ok: false, error: me.description || "Token do Telegram inválido." },
        { status: 400 },
      );
    }

    const setRes = await telegramApiCall(botToken, "setWebhook", {
      url: webhookUrl,
      secret_token: webhookSecret,
      allowed_updates: ["message"],
      drop_pending_updates: false,
    });

    if (!setRes.ok) {
      return NextResponse.json(
        { ok: false, error: setRes.description || "Erro ao registrar webhook no Telegram." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      bot: me.result,
      webhookUrl,
      message: "Webhook ativado com sucesso no Telegram!",
    });
  } catch (err) {
    console.error("[api/assistant/telegram/setup POST] erro:", err);
    return NextResponse.json(
      { ok: false, error: "Falha ao registrar webhook no Telegram." },
      { status: 500 },
    );
  }
}
