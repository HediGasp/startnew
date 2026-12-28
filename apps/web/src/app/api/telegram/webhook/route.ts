import { NextResponse } from "next/server";
import { processAssistantMessage, sendTelegramMessage } from "@/lib/assistant";
import { getSecretValue } from "@/lib/secrets";

/**
 * Webhook seguro do Telegram (PRD seção 15):
 * - Valida header `x-telegram-bot-api-secret-token`
 * - Aceita apenas o ID do grupo configurado (`TELEGRAM_GROUP_ID` ou salvo no banco)
 * - Aceita apenas os IDs de usuário autorizados (`TELEGRAM_ALLOWED_USER_IDS` ou salvo no banco)
 *
 * Qualquer remetente fora da allowlist é ignorado com HTTP 200 (evita retries)
 * e sem disparar IA nem alterações no banco.
 */
export async function POST(request: Request) {
  const { value: expectedSecret } = await getSecretValue("telegram_webhook_secret");
  const receivedSecret = request.headers.get("x-telegram-bot-api-secret-token");

  if (!expectedSecret || receivedSecret !== expectedSecret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: {
    message?: {
      chat?: { id?: number | string };
      from?: { id?: number | string };
      text?: string;
    };
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const [{ value: groupIdRaw }, { value: allowedUsersRaw }, { value: botToken }] =
    await Promise.all([
      getSecretValue("telegram_group_id"),
      getSecretValue("telegram_allowed_user_ids"),
      getSecretValue("telegram_bot_token"),
    ]);

  const groupId = groupIdRaw.trim();
  const allowedUsers = allowedUsersRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const chatId = String(body.message?.chat?.id ?? "");
  const userId = String(body.message?.from?.id ?? "");

  if (
    !groupId ||
    chatId !== groupId ||
    !userId ||
    !allowedUsers.includes(userId)
  ) {
    // Estranho é ignorado silenciosamente (sem erro detalhado)
    return NextResponse.json({ ok: true, ignored: true });
  }

  const text = (body.message?.text ?? "").trim();
  if (!text) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const result = await processAssistantMessage({
    text,
    origem: "telegram",
  });

  let sent = false;
  if (botToken && result.reply) {
    sent = await sendTelegramMessage(botToken, chatId, result.reply);
  }

  return NextResponse.json({
    ok: true,
    mode: result.mode,
    sent,
    tokens: result.tokens,
  });
}
