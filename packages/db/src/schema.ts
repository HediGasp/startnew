import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const auditFields = {
  id: uuid("id").defaultRandom().primaryKey(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).defaultNow().notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
    .defaultNow()
    .notNull(),
  criadoPor: uuid("criado_por"),
  arquivadoEm: timestamp("arquivado_em", { withTimezone: true }),
};

export const marcas = pgTable("marcas", {
  ...auditFields,
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  logoUrl: text("logo_url"),
  coresJson: jsonb("cores_json").$type<Record<string, string>>(),
  contatosJson: jsonb("contatos_json").$type<Record<string, string>>(),
  rodapeOrcamento: text("rodape_orcamento"),
});

export const usuarios = pgTable("usuarios", {
  ...auditFields,
  nome: text("nome").notNull(),
  email: text("email").notNull().unique(),
  senhaHash: text("senha_hash").notNull(),
  telegramId: text("telegram_id"),
});

export const canais = pgTable("canais", {
  ...auditFields,
  nome: text("nome").notNull(),
  taxaBps: integer("taxa_bps").notNull().default(0),
  taxaFixa: integer("taxa_fixa").notNull().default(0),
});

export const contatos = pgTable("contatos", {
  ...auditFields,
  nome: text("nome").notNull(),
  telefone: text("telefone"),
  instagram: text("instagram"),
  canalId: uuid("canal_id").references(() => canais.id),
  tipo: text("tipo").notNull().default("prospecto"),
  notas: text("notas"),
  consentimento: boolean("consentimento").notNull().default(false),
});

export const oportunidades = pgTable("oportunidades", {
  ...auditFields,
  marcaId: uuid("marca_id")
    .notNull()
    .references(() => marcas.id),
  contatoId: uuid("contato_id").references(() => contatos.id),
  clienteNome: text("cliente_nome").notNull(),
  titulo: text("titulo").notNull(),
  canalId: uuid("canal_id").references(() => canais.id),
  etapa: text("etapa").notNull().default("novo"),
  valorEstimado: integer("valor_estimado").notNull().default(0),
  proximoRetorno: text("proximo_retorno"),
  motivoPerda: text("motivo_perda"),
});

export const produtos = pgTable("produtos", {
  ...auditFields,
  marcaId: uuid("marca_id")
    .notNull()
    .references(() => marcas.id),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  pesoMg: bigint("peso_mg", { mode: "number" }).notNull().default(0),
  tempoS: integer("tempo_s").notNull().default(0),
  precoSugerido: integer("preco_sugerido").notNull().default(0),
  ativo: boolean("ativo").notNull().default(true),
});

export const impressoras = pgTable("impressoras", {
  ...auditFields,
  nome: text("nome").notNull(),
  modelo: text("modelo").notNull(),
  potenciaMediaW: integer("potencia_media_w").notNull().default(200),
  potenciaPicoW: integer("potencia_pico_w").notNull().default(700),
  valorPago: integer("valor_pago").notNull().default(0),
  valorResidual: integer("valor_residual").notNull().default(0),
  vidaUtilHoras: integer("vida_util_horas").notNull().default(3000),
  manutencaoPorHora: integer("manutencao_por_hora").notNull().default(20),
  ativa: boolean("ativa").notNull().default(true),
});

export const rolos = pgTable("rolos", {
  ...auditFields,
  material: text("material").notNull(),
  cor: text("cor").notNull(),
  marca: text("marca"),
  pesoNominalMg: bigint("peso_nominal_mg", { mode: "number" }).notNull(),
  preco: integer("preco").notNull(),
  situacao: text("situacao").notNull().default("lacrado"),
  abertoEm: timestamp("aberto_em", { withTimezone: true }),
  encerradoEm: timestamp("encerrado_em", { withTimezone: true }),
  historicoJson: jsonb("historico_json"),
});

export const insumos = pgTable("insumos", {
  ...auditFields,
  nome: text("nome").notNull(),
  unidade: text("unidade").notNull().default("un"),
  quantidade: integer("quantidade").notNull().default(0),
  minimo: integer("minimo").notNull().default(0),
  custoUnitario: integer("custo_unitario").notNull().default(0),
});

export const orcamentos = pgTable("orcamentos", {
  ...auditFields,
  numero: integer("numero").notNull().unique(),
  marcaId: uuid("marca_id")
    .notNull()
    .references(() => marcas.id),
  contatoId: uuid("contato_id").references(() => contatos.id),
  clienteNome: text("cliente_nome"),
  canalId: uuid("canal_id").references(() => canais.id),
  produtoNome: text("produto_nome").notNull(),
  unidades: integer("unidades").notNull().default(1),
  situacao: text("situacao").notNull().default("rascunho"),
  motivoRecusa: text("motivo_recusa"),
  custo: integer("custo").notNull().default(0),
  total: integer("total").notNull().default(0),
  pesoTotalMg: bigint("peso_total_mg", { mode: "number" }).notNull().default(0),
  tempoTotalS: integer("tempo_total_s").notNull().default(0),
  validade: timestamp("validade", { withTimezone: true }),
  enviadoEm: timestamp("enviado_em", { withTimezone: true }),
  tokenHash: text("token_hash").unique(),
  observacoes: text("observacoes"),
});

export const orcamentoItens = pgTable("orcamento_itens", {
  ...auditFields,
  orcamentoId: uuid("orcamento_id")
    .notNull()
    .references(() => orcamentos.id),
  produtoId: uuid("produto_id").references(() => produtos.id),
  descricao: text("descricao").notNull(),
  quantidade: integer("quantidade").notNull().default(1),
  parametrosJson: jsonb("parametros_json").notNull(),
  custo: integer("custo").notNull(),
  preco: integer("preco").notNull(),
});

export const pedidos = pgTable("pedidos", {
  ...auditFields,
  numero: integer("numero").notNull().unique(),
  orcamentoId: uuid("orcamento_id").references(() => orcamentos.id),
  marcaId: uuid("marca_id")
    .notNull()
    .references(() => marcas.id),
  contatoId: uuid("contato_id").references(() => contatos.id),
  clienteNome: text("cliente_nome").notNull(),
  produtoNome: text("produto_nome").notNull(),
  unidades: integer("unidades").notNull().default(1),
  situacao: text("situacao").notNull().default("aguardando_sinal"),
  prazo: text("prazo"),
  custoOrcado: integer("custo_orcado").notNull().default(0),
  total: integer("total").notNull().default(0),
  sinal: integer("sinal").notNull().default(0),
  sinalPagoEm: timestamp("sinal_pago_em", { withTimezone: true }),
  saldoPagoEm: timestamp("saldo_pago_em", { withTimezone: true }),
});

export const impressoes = pgTable("impressoes", {
  ...auditFields,
  pedidoId: uuid("pedido_id").references(() => pedidos.id),
  impressoraId: uuid("impressora_id").references(() => impressoras.id),
  descricao: text("descricao").notNull(),
  situacao: text("situacao").notNull().default("planejada"),
  progressoFalhaPct: integer("progresso_falha_pct"),
  inicioEm: timestamp("inicio_em", { withTimezone: true }),
  fimEm: timestamp("fim_em", { withTimezone: true }),
});

export const categorias = pgTable("categorias", {
  ...auditFields,
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  tipo: text("tipo").notNull(), // receita | despesa
});

export const lancamentos = pgTable("lancamentos", {
  ...auditFields,
  tipo: text("tipo").notNull(), // receita | despesa
  marcaId: uuid("marca_id").references(() => marcas.id),
  categoriaId: uuid("categoria_id").references(() => categorias.id),
  pedidoId: uuid("pedido_id").references(() => pedidos.id),
  descricao: text("descricao").notNull(),
  valor: integer("valor").notNull(),
  competencia: text("competencia").notNull(), // YYYY-MM
  vencimento: text("vencimento").notNull(), // YYYY-MM-DD
  pagoEm: timestamp("pago_em", { withTimezone: true }),
  formaPagamento: text("forma_pagamento").notNull().default("Pix"),
});

export const metas = pgTable("metas", {
  ...auditFields,
  marcaId: uuid("marca_id").references(() => marcas.id),
  indicador: text("indicador").notNull(),
  label: text("label").notNull(),
  valorAlvo: integer("valor_alvo").notNull().default(0),
  unidade: text("unidade").notNull().default("brl"),
});

export const iaLogs = pgTable("ia_logs", {
  ...auditFields,
  origem: text("origem").notNull().default("telegram"),
  comando: text("comando").notNull(),
  resumo: text("resumo").notNull(),
  tokens: integer("tokens").notNull().default(0),
  custo: integer("custo").notNull().default(0),
  desfeito: boolean("desfeito").notNull().default(false),
});

export const configuracoes = pgTable("configuracoes", {
  ...auditFields,
  chave: text("chave").notNull().unique(),
  valorJson: jsonb("valor_json").notNull(),
});

export const segredos = pgTable("segredos", {
  ...auditFields,
  provedor: text("provedor").notNull().unique(),
  valorCifrado: text("valor_cifrado").notNull(),
});

export const auditoria = pgTable("auditoria", {
  ...auditFields,
  usuarioId: uuid("usuario_id").references(() => usuarios.id),
  origem: text("origem").notNull().default("web"),
  acao: text("acao").notNull(),
  antesJson: jsonb("antes_json"),
  depoisJson: jsonb("depois_json"),
});
