import { z } from "zod";

/**
 * Convenções do PRD (seção 13):
 * - Dinheiro em centavos (inteiro, BRL)
 * - Taxas percentuais em basis points (bps): 1% = 100 bps, 100% = 10000 bps
 * - Peso em miligramas (mg): 1 g = 1000 mg, 1 kg = 1.000.000 mg
 * - Tempo em segundos (s): 1 h = 3600 s, 1 min = 60 s
 */

export const filamentInputSchema = z.object({
  id: z.string().optional(),
  cor: z.string().min(1, "Informe a cor"),
  material: z.string().default("PLA"),
  totalMg: z.number().int().min(0),
  modeloMg: z.number().int().min(0).optional(),
  purgaMg: z.number().int().min(0).optional(),
  torreMg: z.number().int().min(0).optional(),
  precoRoloCentavos: z.number().int().min(0),
  pesoRoloMg: z.number().int().positive(),
});

export type FilamentInput = z.infer<typeof filamentInputSchema>;

export const plateInputSchema = z.object({
  id: z.string().optional(),
  nome: z.string().default("Mesa 1"),
  tempoS: z.number().int().min(0),
  trocas: z.number().int().min(0).default(0),
  unidades: z.number().int().positive().default(1),
  filamentos: z.array(filamentInputSchema).min(1),
});

export type PlateInput = z.infer<typeof plateInputSchema>;

export const roundingModeSchema = z.enum([
  "exato",
  "terminar_90",
  "inteiro_cima",
  "multiplo_5",
]);

export type RoundingMode = z.infer<typeof roundingModeSchema>;

export const profitModeSchema = z.enum(["markup_custo", "margem_venda"]);

export type ProfitMode = z.infer<typeof profitModeSchema>;

export const pricingParamsSchema = z.object({
  potenciaMediaW: z.number().min(0),
  tarifaKwhCentavos: z.number().int().min(0),
  valorHoraMaquinaCentavos: z.number().int().min(0),
  riscoFalhaBps: z.number().int().min(0).max(10000),
  maoDeObraS: z.number().int().min(0),
  valorHoraTrabalhoCentavos: z.number().int().min(0),
  embalagemInsumosCentavos: z.number().int().min(0),
  taxaCanalBps: z.number().int().min(0).max(10000),
  taxaFixaCanalCentavos: z.number().int().min(0),
  impostoBps: z.number().int().min(0).max(10000),
  /**
   * Quando `modoLucro === "markup_custo"`: lucro desejado em bps sobre o CUSTO (100% = 10000 bps -> custo R$ 20 dá R$ 20 de lucro líquido).
   * Quando `modoLucro === "margem_venda"`: margem desejada em bps sobre o PREÇO DE VENDA (fórmula da seção 7.2 do PRD).
   */
  margemBps: z.number().int().min(0).max(100000),
  modoLucro: profitModeSchema.default("markup_custo"),
  precoMinimoCentavos: z.number().int().min(0).default(0),
  arredondamento: roundingModeSchema.default("exato"),
});

/**
 * Calcula o custo/hora de uma impressora com base em depreciação e manutenção.
 * Fórmula padrão: (valorPago - valorResidual) / vidaUtilHoras + manutencaoPorHora.
 */
export function calcularValorHoraImpressora(input: {
  valorPagoCentavos: number;
  valorResidualCentavos: number;
  vidaUtilHoras: number;
  manutencaoPorHoraCentavos: number;
}): {
  depreciacaoPorHoraCentavos: number;
  manutencaoPorHoraCentavos: number;
  totalPorHoraCentavos: number;
} {
  const baseDepreciavel = Math.max(
    0,
    input.valorPagoCentavos - input.valorResidualCentavos,
  );
  const horas = Math.max(1, input.vidaUtilHoras);
  const depreciacaoPorHoraCentavos = Math.round(baseDepreciavel / horas);
  const manutencaoPorHoraCentavos = Math.max(
    0,
    input.manutencaoPorHoraCentavos,
  );
  return {
    depreciacaoPorHoraCentavos,
    manutencaoPorHoraCentavos,
    totalPorHoraCentavos: depreciacaoPorHoraCentavos + manutencaoPorHoraCentavos,
  };
}

export type PricingParams = z.infer<typeof pricingParamsSchema>;

export interface FilamentBreakdown {
  cor: string;
  material: string;
  totalMg: number;
  modeloMg?: number;
  purgaMg?: number;
  torreMg?: number;
  custoCentavos: number;
}

export interface PlateCostBreakdown {
  nome: string;
  tempoS: number;
  trocas: number;
  unidades: number;
  pesoTotalMg: number;
  materialCentavos: number;
  energiaCentavos: number;
  maquinaCentavos: number;
  riscoCentavos: number;
  filamentos: FilamentBreakdown[];
}

export interface PricingResult {
  mesas: PlateCostBreakdown[];
  tempoTotalS: number;
  pesoTotalMg: number;
  totalTrocas: number;
  totalUnidades: number;
  materialCentavos: number;
  energiaCentavos: number;
  maquinaCentavos: number;
  riscoCentavos: number;
  maoDeObraCentavos: number;
  embalagemInsumosCentavos: number;
  custoTotalCentavos: number;
  denominadorBps: number;
  bloqueado: boolean;
  motivoBloqueio?: string;
  precoCalculadoCentavos: number;
  precoSugeridoCentavos: number;
  taxaCanalValorCentavos: number;
  impostoValorCentavos: number;
  taxaFixaCanalCentavos: number;
  lucroLiquidoCentavos: number;
  margemEfetivaBps: number;
  markupPercentual: number;
  custoPorUnidadeCentavos: number;
  precoPorUnidadeCentavos: number;
  lucroPorHoraMaquinaCentavos: number;
}

/**
 * Aplica arredondamento configurável ao preço em centavos.
 */
export function aplicarArredondamento(
  centavos: number,
  modo: RoundingMode,
): number {
  if (centavos <= 0 || modo === "exato") return centavos;

  switch (modo) {
    case "inteiro_cima": {
      return Math.ceil(centavos / 100) * 100;
    }
    case "multiplo_5": {
      return Math.ceil(centavos / 500) * 500;
    }
    case "terminar_90": {
      const reais = Math.floor(centavos / 100);
      const candidato = reais * 100 + 90;
      return candidato >= centavos ? candidato : (reais + 1) * 100 + 90;
    }
    default:
      return centavos;
  }
}

/**
 * Motor de precificação conforme seção 7.2 do PRD.
 */
export function calcularOrcamento(
  mesas: PlateInput[],
  params: PricingParams,
): PricingResult {
  const mesasValidadas = z.array(plateInputSchema).min(1).parse(mesas);
  const p = pricingParamsSchema.parse(params);

  let tempoTotalS = 0;
  let pesoTotalMg = 0;
  let totalTrocas = 0;
  let totalUnidades = 0;
  let materialCentavos = 0;
  let energiaCentavos = 0;
  let maquinaCentavos = 0;
  let riscoCentavos = 0;

  const mesasBreakdown: PlateCostBreakdown[] = mesasValidadas.map((mesa) => {
    const horas = mesa.tempoS / 3600;
    let pesoMesaMg = 0;
    let matMesaRaw = 0;

    const filamentosBreakdown: FilamentBreakdown[] = mesa.filamentos.map((f) => {
      pesoMesaMg += f.totalMg;
      const custoRaw = (f.totalMg * f.precoRoloCentavos) / f.pesoRoloMg;
      matMesaRaw += custoRaw;
      return {
        cor: f.cor,
        material: f.material,
        totalMg: f.totalMg,
        modeloMg: f.modeloMg,
        purgaMg: f.purgaMg,
        torreMg: f.torreMg,
        custoCentavos: Math.round(custoRaw),
      };
    });

    const matMesaCentavos = Math.round(matMesaRaw);
    const energiaMesaCentavos = Math.round(
      (p.potenciaMediaW / 1000) * horas * p.tarifaKwhCentavos,
    );
    const maquinaMesaCentavos = Math.round(horas * p.valorHoraMaquinaCentavos);
    const baseRisco = matMesaCentavos + energiaMesaCentavos + maquinaMesaCentavos;
    const riscoMesaCentavos = Math.round((baseRisco * p.riscoFalhaBps) / 10000);

    tempoTotalS += mesa.tempoS;
    pesoTotalMg += pesoMesaMg;
    totalTrocas += mesa.trocas;
    totalUnidades += mesa.unidades;
    materialCentavos += matMesaCentavos;
    energiaCentavos += energiaMesaCentavos;
    maquinaCentavos += maquinaMesaCentavos;
    riscoCentavos += riscoMesaCentavos;

    return {
      nome: mesa.nome,
      tempoS: mesa.tempoS,
      trocas: mesa.trocas,
      unidades: mesa.unidades,
      pesoTotalMg: pesoMesaMg,
      materialCentavos: matMesaCentavos,
      energiaCentavos: energiaMesaCentavos,
      maquinaCentavos: maquinaMesaCentavos,
      riscoCentavos: riscoMesaCentavos,
      filamentos: filamentosBreakdown,
    };
  });

  const maoDeObraCentavos = Math.round(
    (p.maoDeObraS / 3600) * p.valorHoraTrabalhoCentavos,
  );
  const embalagemInsumosCentavos = p.embalagemInsumosCentavos;

  const custoTotalCentavos =
    materialCentavos +
    energiaCentavos +
    maquinaCentavos +
    riscoCentavos +
    maoDeObraCentavos +
    embalagemInsumosCentavos;

  const somaTaxasBps =
    p.modoLucro === "margem_venda"
      ? p.taxaCanalBps + p.impostoBps + p.margemBps
      : p.taxaCanalBps + p.impostoBps;
  const denominadorBps = 10000 - somaTaxasBps;

  if (denominadorBps <= 0) {
    return {
      mesas: mesasBreakdown,
      tempoTotalS,
      pesoTotalMg,
      totalTrocas,
      totalUnidades,
      materialCentavos,
      energiaCentavos,
      maquinaCentavos,
      riscoCentavos,
      maoDeObraCentavos,
      embalagemInsumosCentavos,
      custoTotalCentavos,
      denominadorBps,
      bloqueado: true,
      motivoBloqueio:
        p.modoLucro === "margem_venda"
          ? "A soma de taxa do canal, imposto e margem atingiu 100% ou mais. Reduza um dos percentuais."
          : "A soma de taxa do canal e imposto atingiu 100% ou mais. Reduza um dos percentuais.",
      precoCalculadoCentavos: 0,
      precoSugeridoCentavos: 0,
      taxaCanalValorCentavos: 0,
      impostoValorCentavos: 0,
      taxaFixaCanalCentavos: p.taxaFixaCanalCentavos,
      lucroLiquidoCentavos: 0,
      margemEfetivaBps: 0,
      markupPercentual: 0,
      custoPorUnidadeCentavos: Math.round(custoTotalCentavos / totalUnidades),
      precoPorUnidadeCentavos: 0,
      lucroPorHoraMaquinaCentavos: 0,
    };
  }

  const lucroDesejadoCentavos =
    p.modoLucro === "markup_custo"
      ? Math.round((custoTotalCentavos * p.margemBps) / 10000)
      : 0;
  const numerador =
    custoTotalCentavos + lucroDesejadoCentavos + p.taxaFixaCanalCentavos;
  const precoCalculadoCentavos = Math.round(
    (numerador * 10000) / denominadorBps,
  );
  const precoComMinimo = Math.max(precoCalculadoCentavos, p.precoMinimoCentavos);
  const precoSugeridoCentavos = aplicarArredondamento(
    precoComMinimo,
    p.arredondamento,
  );

  const taxaCanalValorCentavos = Math.round(
    (precoSugeridoCentavos * p.taxaCanalBps) / 10000,
  );
  const impostoValorCentavos = Math.round(
    (precoSugeridoCentavos * p.impostoBps) / 10000,
  );
  const lucroLiquidoCentavos =
    precoSugeridoCentavos -
    custoTotalCentavos -
    p.taxaFixaCanalCentavos -
    taxaCanalValorCentavos -
    impostoValorCentavos;

  const margemEfetivaBps =
    precoSugeridoCentavos > 0
      ? Math.round((lucroLiquidoCentavos * 10000) / precoSugeridoCentavos)
      : 0;

  const markupPercentual =
    custoTotalCentavos > 0
      ? ((precoSugeridoCentavos - custoTotalCentavos) / custoTotalCentavos) * 100
      : 0;

  const horasTotais = tempoTotalS / 3600;
  const lucroPorHoraMaquinaCentavos =
    horasTotais > 0 ? Math.round(lucroLiquidoCentavos / horasTotais) : 0;

  return {
    mesas: mesasBreakdown,
    tempoTotalS,
    pesoTotalMg,
    totalTrocas,
    totalUnidades,
    materialCentavos,
    energiaCentavos,
    maquinaCentavos,
    riscoCentavos,
    maoDeObraCentavos,
    embalagemInsumosCentavos,
    custoTotalCentavos,
    denominadorBps,
    bloqueado: false,
    precoCalculadoCentavos,
    precoSugeridoCentavos,
    taxaCanalValorCentavos,
    impostoValorCentavos,
    taxaFixaCanalCentavos: p.taxaFixaCanalCentavos,
    lucroLiquidoCentavos,
    margemEfetivaBps,
    markupPercentual,
    custoPorUnidadeCentavos: Math.round(custoTotalCentavos / totalUnidades),
    precoPorUnidadeCentavos: Math.round(precoSugeridoCentavos / totalUnidades),
    lucroPorHoraMaquinaCentavos,
  };
}
