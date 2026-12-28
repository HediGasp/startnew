import crypto from "node:crypto";
import { getSql } from "@gestao3d/db";
import { ensureCoreTablesAndSeedUsers } from "@/lib/auth";

export type SecretKeyName =
  | "openai_api_key"
  | "google_api_key"
  | "anthropic_api_key"
  | "telegram_bot_token"
  | "telegram_webhook_secret"
  | "telegram_group_id"
  | "telegram_allowed_user_ids";

const ENV_MAP: Record<SecretKeyName, string[]> = {
  openai_api_key: ["OPENAI_API_KEY"],
  google_api_key: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  anthropic_api_key: ["ANTHROPIC_API_KEY"],
  telegram_bot_token: ["TELEGRAM_BOT_TOKEN"],
  telegram_webhook_secret: ["TELEGRAM_WEBHOOK_SECRET"],
  telegram_group_id: ["TELEGRAM_GROUP_ID"],
  telegram_allowed_user_ids: ["TELEGRAM_ALLOWED_USER_IDS"],
};

export interface SecretStatus {
  key: SecretKeyName;
  configured: boolean;
  source: "env" | "db" | "none";
  hint: string;
}

function getEncryptionKey(): Buffer {
  const raw = (
    process.env.MASTER_KEY ||
    process.env.BETTER_AUTH_SECRET ||
    ""
  ).trim();

  if (!raw || raw.length < 16) {
    throw new Error(
      "Configure MASTER_KEY (64 chars hex) ou BETTER_AUTH_SECRET nas variáveis de ambiente para cifrar segredos.",
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptSecret(plain: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Formato de segredo cifrado inválido.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function getEnvValue(key: SecretKeyName): string {
  for (const envName of ENV_MAP[key]) {
    const val = process.env[envName]?.trim();
    if (val) return val;
  }
  return "";
}

function maskHint(key: SecretKeyName, value: string): string {
  if (!value) return "";
  if (key === "telegram_group_id" || key === "telegram_allowed_user_ids") {
    return value;
  }
  if (value.length <= 8) return "••••";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export async function getSecretValue(key: SecretKeyName): Promise<{
  value: string;
  source: "env" | "db" | "none";
}> {
  const envVal = getEnvValue(key);
  if (envVal) {
    return { value: envVal, source: "env" };
  }

  try {
    await ensureCoreTablesAndSeedUsers();
    const sql = getSql();
    const rows = await sql<{ valor_cifrado: string }[]>`
      SELECT valor_cifrado
      FROM segredos
      WHERE provedor = ${key}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row?.valor_cifrado) {
      return { value: "", source: "none" };
    }
    return { value: decryptSecret(row.valor_cifrado), source: "db" };
  } catch (err) {
    console.error(`[secrets] erro ao ler ${key}:`, err);
    return { value: "", source: "none" };
  }
}

export async function setSecretValue(
  key: SecretKeyName,
  value: string,
  userId?: string,
): Promise<void> {
  const trimmed = value.trim();
  if (!trimmed) return;
  await ensureCoreTablesAndSeedUsers();
  const sql = getSql();
  const encrypted = encryptSecret(trimmed);
  await sql`
    INSERT INTO segredos (provedor, valor_cifrado, criado_por, atualizado_em)
    VALUES (${key}, ${encrypted}, ${userId ?? null}::uuid, now())
    ON CONFLICT (provedor)
    DO UPDATE SET
      valor_cifrado = EXCLUDED.valor_cifrado,
      criado_por = EXCLUDED.criado_por,
      atualizado_em = now()
  `;
}

export async function deleteSecretValue(key: SecretKeyName): Promise<void> {
  await ensureCoreTablesAndSeedUsers();
  const sql = getSql();
  await sql`DELETE FROM segredos WHERE provedor = ${key}`;
}

export async function getAllSecretStatuses(): Promise<Record<SecretKeyName, SecretStatus>> {
  const keys = Object.keys(ENV_MAP) as SecretKeyName[];
  const result = {} as Record<SecretKeyName, SecretStatus>;

  let dbRows = new Map<string, string>();
  try {
    if (process.env.DATABASE_URL) {
      await ensureCoreTablesAndSeedUsers();
      const sql = getSql();
      const rows = await sql<{ provedor: string; valor_cifrado: string }[]>`
        SELECT provedor, valor_cifrado FROM segredos
      `;
      dbRows = new Map(rows.map((r) => [r.provedor, r.valor_cifrado]));
    }
  } catch (err) {
    console.error("[secrets] erro ao listar segredos:", err);
  }

  for (const key of keys) {
    const envVal = getEnvValue(key);
    if (envVal) {
      result[key] = {
        key,
        configured: true,
        source: "env",
        hint: maskHint(key, envVal),
      };
      continue;
    }

    const encrypted = dbRows.get(key);
    if (encrypted) {
      let hint = "Salvo (cifrado)";
      try {
        hint = maskHint(key, decryptSecret(encrypted));
      } catch {
        hint = "Erro ao decifrar (verifique MASTER_KEY)";
      }
      result[key] = {
        key,
        configured: true,
        source: "db",
        hint,
      };
      continue;
    }

    result[key] = {
      key,
      configured: false,
      source: "none",
      hint: "",
    };
  }

  return result;
}
