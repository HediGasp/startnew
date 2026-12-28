import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@gestao3d/db";

const COOKIE_NAME = "gestao3d_session";
const SHORT_TTL_SECONDS = 60 * 60 * 12; // 12 horas
const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 dias

function getSecret(): string {
  const s =
    process.env.BETTER_AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    "";
  if (!s || s.length < 16) {
    throw new Error(
      "Configure BETTER_AUTH_SECRET (mínimo 16 caracteres) nas variáveis de ambiente.",
    );
  }
  return s;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHex] = stored.split(":");
  if (!salt || !originalHex) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (candidate.length !== original.length) return false;
  return crypto.timingSafeEqual(candidate, original);
}

export interface SessionPayload {
  userId: string;
  email: string;
  nome: string;
  exp: number;
}

function sign(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(
  user: {
    id: string;
    email: string;
    nome: string;
  },
  remember = true,
): string {
  const ttl = remember ? REMEMBER_TTL_SECONDS : SHORT_TTL_SECONDS;
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    nome: user.nome,
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const expected = sign(b64);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(b64, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export function getSessionCookieConfig(token: string, remember = true) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: REMEMBER_TTL_SECONDS } : {}),
  };
}

export function getLogoutCookieConfig() {
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

/**
 * Garante que as tabelas mínimas existam e, se `usuarios` estiver vazia,
 * cria os usuários definidos por variáveis de ambiente (ADMIN_EMAIL/PASSWORD e opcional PARTNER_EMAIL/PASSWORD).
 */
export async function ensureCoreTablesAndSeedUsers() {
  const sql = getSql();
  await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;
  await sql`
    CREATE TABLE IF NOT EXISTS usuarios (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      nome text NOT NULL,
      email text NOT NULL UNIQUE,
      senha_hash text NOT NULL,
      telegram_id text
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS configuracoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      chave text NOT NULL UNIQUE,
      valor_json jsonb NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS auditoria (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      usuario_id uuid REFERENCES usuarios(id),
      origem text NOT NULL DEFAULT 'web',
      acao text NOT NULL,
      antes_json jsonb,
      depois_json jsonb
    )
  `;

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "Admin";
  if (adminEmail && adminPassword) {
    const existing =
      await sql`SELECT id FROM usuarios WHERE email = ${adminEmail} LIMIT 1`;
    if (existing.length === 0) {
      await sql`
        INSERT INTO usuarios (nome, email, senha_hash)
        VALUES (${adminName}, ${adminEmail}, ${hashPassword(adminPassword)})
      `;
    }
  }

  const partnerEmail = process.env.PARTNER_EMAIL?.trim().toLowerCase();
  const partnerPassword = process.env.PARTNER_PASSWORD;
  const partnerName = process.env.PARTNER_NAME?.trim() || "Parceiro(a)";
  if (partnerEmail && partnerPassword) {
    const existing =
      await sql`SELECT id FROM usuarios WHERE email = ${partnerEmail} LIMIT 1`;
    if (existing.length === 0) {
      await sql`
        INSERT INTO usuarios (nome, email, senha_hash)
        VALUES (${partnerName}, ${partnerEmail}, ${hashPassword(partnerPassword)})
      `;
    }
  }
}
