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

export const impressoras = pgTable("impressoras", {
  ...auditFields,
  nome: text("nome").notNull(),
  modelo: text("modelo").notNull(),
  potenciaMediaW: integer("potencia_media_w").notNull().default(150),
  valorHora: integer("valor_hora").notNull().default(100),
  ativa: boolean("ativa").notNull().default(true),
});

export const rolos = pgTable("rolos", {
  ...auditFields,
  material: text("material").notNull(),
  cor: text("cor").notNull(),
  marca: text("marca"),
  pesoNominalMg: bigint("peso_nominal_mg", { mode: "number" }).notNull(),
  preco: integer("preco").notNull(),
  situacao: text("situacao").notNull().default("fechado"),
  impressoraId: uuid("impressora_id").references(() => impressoras.id),
  slot: integer("slot"),
});

export const orcamentos = pgTable("orcamentos", {
  ...auditFields,
  numero: integer("numero").notNull().unique(),
  marcaId: uuid("marca_id")
    .notNull()
    .references(() => marcas.id),
  canalId: uuid("canal_id").references(() => canais.id),
  situacao: text("situacao").notNull().default("rascunho"),
  validade: timestamp("validade", { withTimezone: true }),
  total: integer("total").notNull().default(0),
  tokenHash: text("token_hash"),
});

export const orcamentoItens = pgTable("orcamento_itens", {
  ...auditFields,
  orcamentoId: uuid("orcamento_id")
    .notNull()
    .references(() => orcamentos.id),
  descricao: text("descricao").notNull(),
  quantidade: integer("quantidade").notNull().default(1),
  parametrosJson: jsonb("parametros_json").notNull(),
  custo: integer("custo").notNull(),
  preco: integer("preco").notNull(),
});

export const configuracoes = pgTable("configuracoes", {
  ...auditFields,
  chave: text("chave").notNull().unique(),
  valorJson: jsonb("valor_json").notNull(),
});
