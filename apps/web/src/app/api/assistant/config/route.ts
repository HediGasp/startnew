import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  deleteSecretValue,
  getAllSecretStatuses,
  setSecretValue,
  type SecretKeyName,
} from "@/lib/secrets";

const ALLOWED_KEYS = new Set<SecretKeyName>([
  "openai_api_key",
  "google_api_key",
  "anthropic_api_key",
  "telegram_bot_token",
  "telegram_webhook_secret",
  "telegram_group_id",
  "telegram_allowed_user_ids",
]);

function resolveWebhookUrl(request: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    return `${envUrl.replace(/\/+$/, "")}/api/telegram/webhook`;
  }
  const url = new URL(request.url);
  return `${url.origin}/api/telegram/webhook`;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const secrets = await getAllSecretStatuses();
  const hasEncryptionKey = Boolean(
    (process.env.MASTER_KEY || process.env.BETTER_AUTH_SECRET || "").trim().length >= 16,
  );

  return NextResponse.json({
    ok: true,
    webhookUrl: resolveWebhookUrl(request),
    dbConnected: Boolean(process.env.DATABASE_URL),
    hasEncryptionKey,
    secrets,
  });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        ok: false,
        error: "Banco de dados não conectado (DATABASE_URL ausente). Configure no EasyPanel ou no .env.",
      },
      { status: 400 },
    );
  }

  let body: { secrets?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const entries = body?.secrets;
  if (!entries || typeof entries !== "object") {
    return NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 });
  }

  const saved: string[] = [];
  try {
    for (const [k, v] of Object.entries(entries)) {
      if (!ALLOWED_KEYS.has(k as SecretKeyName)) continue;
      if (typeof v !== "string") continue;
      const trimmed = v.trim();
      if (!trimmed) continue;
      await setSecretValue(k as SecretKeyName, trimmed, user.userId);
      saved.push(k);
    }
  } catch (err) {
    console.error("[api/assistant/config PUT] erro:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Erro ao salvar segredos.",
      },
      { status: 500 },
    );
  }

  const secrets = await getAllSecretStatuses();
  return NextResponse.json({
    ok: true,
    saved,
    webhookUrl: resolveWebhookUrl(request),
    secrets,
  });
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key") as SecretKeyName | null;
  if (!key || !ALLOWED_KEYS.has(key)) {
    return NextResponse.json({ ok: false, error: "invalid_key" }, { status: 400 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL não configurada." },
      { status: 400 },
    );
  }

  await deleteSecretValue(key);
  const secrets = await getAllSecretStatuses();
  return NextResponse.json({ ok: true, secrets });
}
