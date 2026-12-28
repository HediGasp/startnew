-- Migração inicial idempotente — Gestão de Impressão 3D (PostgreSQL 16 + pgvector)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE SEQUENCE IF NOT EXISTS seq_orcamento START 1001;
CREATE SEQUENCE IF NOT EXISTS seq_pedido START 2001;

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
);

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
);

CREATE TABLE IF NOT EXISTS canais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  criado_por uuid,
  arquivado_em timestamptz,
  nome text NOT NULL UNIQUE,
  taxa_bps integer NOT NULL DEFAULT 0,
  taxa_fixa integer NOT NULL DEFAULT 0
);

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
);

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
);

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
);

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
);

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
);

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
);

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
);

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
);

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
);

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
);

CREATE TABLE IF NOT EXISTS categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  criado_por uuid,
  arquivado_em timestamptz,
  slug text NOT NULL UNIQUE,
  nome text NOT NULL,
  tipo text NOT NULL
);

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
);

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
);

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
);

CREATE TABLE IF NOT EXISTS configuracoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  criado_por uuid,
  arquivado_em timestamptz,
  chave text NOT NULL UNIQUE,
  valor_json jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS segredos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  criado_por uuid,
  arquivado_em timestamptz,
  provedor text NOT NULL UNIQUE,
  valor_cifrado text NOT NULL
);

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
);

-- RAG (pgvector) — base para Fase 6
CREATE TABLE IF NOT EXISTS documentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  titulo text NOT NULL,
  texto text NOT NULL,
  hash text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS trechos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  documento_id uuid NOT NULL REFERENCES documentos(id) ON DELETE CASCADE,
  titulo text,
  texto text NOT NULL,
  embedding vector(1536)
);

-- Seeds iniciais idempotentes
INSERT INTO marcas (slug, nome, cores_json) VALUES
  ('creajoy', 'Creajoy Lab', '{"primaria":"#00AEEF","destaque":"#FFE600"}'),
  ('pilab', 'Pi Lab', '{"primaria":"#22BDEB","destaque":"#F07A2A"}')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO canais (nome, taxa_bps, taxa_fixa) VALUES
  ('Direto / WhatsApp', 0, 0),
  ('Instagram', 0, 0),
  ('Shopee', 2000, 400),
  ('Mercado Livre', 1900, 600),
  ('Presencial / Indicação', 0, 0)
ON CONFLICT (nome) DO NOTHING;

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
ON CONFLICT (slug) DO NOTHING;
