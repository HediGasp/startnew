import { NextResponse } from "next/server";

/**
 * Webhook seguro do Telegram (PRD seção 15):
 * - Valida header `x-telegram-bot-api-secret-token`
 * - Aceita apenas o ID do grupo configurado (`TELEGRAM_GROUP_ID`)
 * - Aceita apenas os 2 IDs de usuário (`TELEGRAM_ALLOWED_USER_IDS`)
 *
 * Qualquer remetente fora da allowlist é ignorado com HTTP 200 (evita retries)
 * e sem disparar IA nem alterações no banco.
 */
export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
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

  const groupId = process.env.TELEGRAM_GROUP_ID?.trim();
  const allowedUsers = (process.env.TELEGRAM_ALLOWED_USER_IDS ?? "")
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

  // Comandos fixos (/hoje, /fila, /caixa, /atrasados) serão respondidos via worker/Postgres
  // sem chamar IA. A camada de banco será ligada quando DATABASE_URL estiver ativa na VPS.
  return NextResponse.json({
    ok: true,
    received: Boolean(text),
    mode: "queued_pending_db",
  });
}
