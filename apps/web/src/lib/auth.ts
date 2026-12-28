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

let _bootstrapped = false;

/**
 * Garante que TODAS as tabelas do PRD + extensão pgvector + seeds iniciais existam
 * e cria os 2 usuários definidos nas variáveis de ambiente (ADMIN_EMAIL/PASSWORD e PARTNER_EMAIL/PASSWORD).
 * Idempotente: seguro rodar em qualquer inicialização.
 */
export async function ensureCoreTablesAndSeedUsers() {
  if (_bootstrapped) return;
  const sql = getSql();
  await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;
  await sql`CREATE EXTENSION IF NOT EXISTS "vector"`;
  await sql`CREATE SEQUENCE IF NOT EXISTS seq_orcamento START 1001`;
  await sql`CREATE SEQUENCE IF NOT EXISTS seq_pedido START 2001`;
  await sql`
    CREATE TABLE IF NOT EXISTS marcas (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      slug text NOT NULL UNIQUE,
      nome text NOT NULL,
      logo_url text,
      cores_json jsonb,
      contatos_json jsonb,
      rodape_orcamento text
    )
  `;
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
    CREATE TABLE IF NOT EXISTS canais (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      nome text NOT NULL UNIQUE,
      taxa_bps integer NOT NULL DEFAULT 0,
      taxa_fixa integer NOT NULL DEFAULT 0
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS contatos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      nome text NOT NULL,
      telefone text,
      instagram text,
      canal_id uuid REFERENCES canais(id),
      tipo text NOT NULL DEFAULT 'prospecto',
      notas text,
      consentimento boolean NOT NULL DEFAULT false
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS oportunidades (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      marca_id uuid NOT NULL REFERENCES marcas(id),
      contato_id uuid REFERENCES contatos(id),
      cliente_nome text NOT NULL,
      titulo text NOT NULL,
      canal_id uuid REFERENCES canais(id),
      etapa text NOT NULL DEFAULT 'novo',
      valor_estimado integer NOT NULL DEFAULT 0,
      proximo_retorno text,
      motivo_perda text
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS produtos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      marca_id uuid NOT NULL REFERENCES marcas(id),
      nome text NOT NULL,
      descricao text,
      peso_mg bigint NOT NULL DEFAULT 0,
      tempo_s integer NOT NULL DEFAULT 0,
      preco_sugerido integer NOT NULL DEFAULT 0,
      ativo boolean NOT NULL DEFAULT true
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS impressoras (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      nome text NOT NULL,
      modelo text NOT NULL,
      potencia_media_w integer NOT NULL DEFAULT 200,
      potencia_pico_w integer NOT NULL DEFAULT 700,
      valor_pago integer NOT NULL DEFAULT 0,
      valor_residual integer NOT NULL DEFAULT 0,
      vida_util_horas integer NOT NULL DEFAULT 3000,
      manutencao_por_hora integer NOT NULL DEFAULT 20,
      ativa boolean NOT NULL DEFAULT true
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS rolos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      material text NOT NULL,
      cor text NOT NULL,
      marca text,
      peso_nominal_mg bigint NOT NULL,
      preco integer NOT NULL,
      situacao text NOT NULL DEFAULT 'lacrado',
      aberto_em timestamptz,
      encerrado_em timestamptz,
      historico_json jsonb
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS insumos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      nome text NOT NULL,
      unidade text NOT NULL DEFAULT 'un',
      quantidade integer NOT NULL DEFAULT 0,
      minimo integer NOT NULL DEFAULT 0,
      custo_unitario integer NOT NULL DEFAULT 0
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS orcamentos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      numero integer NOT NULL UNIQUE DEFAULT nextval('seq_orcamento'),
      marca_id uuid NOT NULL REFERENCES marcas(id),
      contato_id uuid REFERENCES contatos(id),
      cliente_nome text,
      canal_id uuid REFERENCES canais(id),
      produto_nome text NOT NULL,
      unidades integer NOT NULL DEFAULT 1,
      situacao text NOT NULL DEFAULT 'rascunho',
      motivo_recusa text,
      custo integer NOT NULL DEFAULT 0,
      total integer NOT NULL DEFAULT 0,
      peso_total_mg bigint NOT NULL DEFAULT 0,
      tempo_total_s integer NOT NULL DEFAULT 0,
      validade timestamptz,
      enviado_em timestamptz,
      token_hash text UNIQUE,
      observacoes text
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS orcamento_itens (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      orcamento_id uuid NOT NULL REFERENCES orcamentos(id),
      produto_id uuid REFERENCES produtos(id),
      descricao text NOT NULL,
      quantidade integer NOT NULL DEFAULT 1,
      parametros_json jsonb NOT NULL,
      custo integer NOT NULL,
      preco integer NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS pedidos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      numero integer NOT NULL UNIQUE DEFAULT nextval('seq_pedido'),
      orcamento_id uuid REFERENCES orcamentos(id),
      marca_id uuid NOT NULL REFERENCES marcas(id),
      contato_id uuid REFERENCES contatos(id),
      cliente_nome text NOT NULL,
      produto_nome text NOT NULL,
      unidades integer NOT NULL DEFAULT 1,
      situacao text NOT NULL DEFAULT 'aguardando_sinal',
      prazo text,
      custo_orcado integer NOT NULL DEFAULT 0,
      total integer NOT NULL DEFAULT 0,
      sinal integer NOT NULL DEFAULT 0,
      sinal_pago_em timestamptz,
      saldo_pago_em timestamptz
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS impressoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      pedido_id uuid REFERENCES pedidos(id),
      impressora_id uuid REFERENCES impressoras(id),
      descricao text NOT NULL,
      situacao text NOT NULL DEFAULT 'planejada',
      progresso_falha_pct integer,
      inicio_em timestamptz,
      fim_em timestamptz
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS categorias (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      slug text NOT NULL UNIQUE,
      nome text NOT NULL,
      tipo text NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS lancamentos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      tipo text NOT NULL,
      marca_id uuid REFERENCES marcas(id),
      categoria_id uuid REFERENCES categorias(id),
      pedido_id uuid REFERENCES pedidos(id),
      descricao text NOT NULL,
      valor integer NOT NULL,
      competencia text NOT NULL,
      vencimento text NOT NULL,
      pago_em timestamptz,
      forma_pagamento text NOT NULL DEFAULT 'Pix'
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS metas (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      marca_id uuid REFERENCES marcas(id),
      indicador text NOT NULL,
      label text NOT NULL,
      valor_alvo integer NOT NULL DEFAULT 0,
      unidade text NOT NULL DEFAULT 'brl'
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
  await sql`
    CREATE TABLE IF NOT EXISTS segredos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      provedor text NOT NULL UNIQUE,
      valor_cifrado text NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ia_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      criado_por uuid,
      arquivado_em timestamptz,
      origem text NOT NULL DEFAULT 'telegram',
      comando text NOT NULL,
      resumo text NOT NULL,
      tokens integer NOT NULL DEFAULT 0,
      custo integer NOT NULL DEFAULT 0,
      desfeito boolean NOT NULL DEFAULT false
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS documentos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      criado_em timestamptz NOT NULL DEFAULT now(),
      atualizado_em timestamptz NOT NULL DEFAULT now(),
      titulo text NOT NULL,
      texto text NOT NULL,
      hash text NOT NULL UNIQUE
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS trechos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      documento_id uuid NOT NULL REFERENCES documentos(id) ON DELETE CASCADE,
      titulo text,
      texto text NOT NULL,
      embedding vector(1536)
    )
  `;
  await sql`
    INSERT INTO marcas (slug, nome, cores_json) VALUES
      ('creajoy', 'Creajoy Lab', '{"primaria":"#00AEEF","destaque":"#FFE600"}'),
      ('pilab', 'Pi Lab', '{"primaria":"#22BDEB","destaque":"#F07A2A"}')
    ON CONFLICT (slug) DO NOTHING
  `;
  await sql`
    INSERT INTO canais (nome, taxa_bps, taxa_fixa) VALUES
      ('Direto / WhatsApp', 0, 0),
      ('Instagram', 0, 0),
      ('Shopee', 2000, 400),
      ('Mercado Livre', 1900, 600),
      ('Presencial / Indicação', 0, 0)
    ON CONFLICT (nome) DO NOTHING
  `;
  await sql`
    INSERT INTO categorias (slug, nome, tipo) VALUES
      ('vendas', 'Vendas', 'receita'),
      ('filamento', 'Filamento', 'despesa'),
      ('insumos', 'Insumos', 'despesa'),
      ('energia', 'Energia', 'despesa'),
      ('taxas-de-canal', 'Taxas de canal', 'despesa'),
      ('frete', 'Frete', 'despesa'),
      ('manutencao', 'Manutenção', 'despesa'),
      ('equipamentos', 'Equipamentos', 'despesa'),
      ('das', 'DAS', 'despesa'),
      ('marketing', 'Marketing', 'despesa'),
      ('outros', 'Outros', 'despesa')
    ON CONFLICT (slug) DO NOTHING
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

  _bootstrapped = true;
}
