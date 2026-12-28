import type { PlateInput, PricingParams } from "./pricing.js";

export interface CanalPreset {
  id: string;
  nome: string;
  taxaBps: number;
  taxaFixaCentavos: number;
  observacao?: string;
}

export const DEFAULT_CANAIS: CanalPreset[] = [
  {
    id: "direto",
    nome: "Direto / WhatsApp",
    taxaBps: 0,
    taxaFixaCentavos: 0,
    observacao: "Sem taxa de marketplace",
  },
  {
    id: "instagram",
    nome: "Instagram",
    taxaBps: 0,
    taxaFixaCentavos: 0,
    observacao: "Venda direta / Pix",
  },
  {
    id: "shopee",
    nome: "Shopee (editável)",
    taxaBps: 2000,
    taxaFixaCentavos: 400,
    observacao: "Conferir taxa real da categoria antes de vender",
  },
  {
    id: "mercado_livre",
    nome: "Mercado Livre (editável)",
    taxaBps: 1900,
    taxaFixaCentavos: 600,
    observacao: "Conferir taxa real do anúncio antes de vender",
  },
  {
    id: "presencial",
    nome: "Presencial / Indicação",
    taxaBps: 0,
    taxaFixaCentavos: 0,
  },
];

export const DEFAULT_PRICING_PARAMS: PricingParams = {
  potenciaMediaW: 150,
  tarifaKwhCentavos: 85,
  valorHoraMaquinaCentavos: 100,
  riscoFalhaBps: 1000,
  maoDeObraS: 0,
  valorHoraTrabalhoCentavos: 2000,
  embalagemInsumosCentavos: 300,
  taxaCanalBps: 0,
  taxaFixaCanalCentavos: 0,
  impostoBps: 0,
  margemBps: 10000, // 100% sobre custo (custo R$ 20 -> R$ 20 de lucro líquido)
  modoLucro: "markup_custo",
  precoMinimoCentavos: 0,
  arredondamento: "exato",
};

/**
 * Exemplo oficial da seção 7.1 e 7.3 do PRD (Poké Ball — 11h59, 156 trocas).
 */
export const POKEBALL_EXAMPLE_PLATES: PlateInput[] = [
  {
    id: "mesa-pokeball",
    nome: "Mesa 1 — Poké Ball",
    tempoS: 11 * 3600 + 59 * 60,
    trocas: 156,
    unidades: 1,
    filamentos: [
      {
        id: "fil-branco",
        cor: "Branco",
        material: "PLA",
        modeloMg: 42000,
        purgaMg: 30120,
        torreMg: 7710,
        totalMg: 79830,
        precoRoloCentavos: 11000,
        pesoRoloMg: 1000000,
      },
      {
        id: "fil-preto",
        cor: "Preto",
        material: "PLA",
        modeloMg: 4770,
        purgaMg: 20210,
        torreMg: 4850,
        totalMg: 29830,
        precoRoloCentavos: 11000,
        pesoRoloMg: 1000000,
      },
      {
        id: "fil-vermelho",
        cor: "Vermelho",
        material: "PLA",
        modeloMg: 45240,
        purgaMg: 12150,
        torreMg: 1910,
        totalMg: 59300,
        precoRoloCentavos: 11000,
        pesoRoloMg: 1000000,
      },
    ],
  },
];

export const MARCAS = [
  {
    id: "creajoy",
    nome: "Creajoy Lab",
    subtitulo: "Loja criativa · Noah",
    corPrimaria: "#00AEEF",
    corDestaque: "#FFE600",
  },
  {
    id: "pilab",
    nome: "Pi Lab",
    subtitulo: "3D Maker Studio · B2B",
    corPrimaria: "#22BDEB",
    corDestaque: "#F07A2A",
  },
] as const;

export type MarcaId = (typeof MARCAS)[number]["id"];
