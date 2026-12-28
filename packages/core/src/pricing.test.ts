import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRICING_PARAMS,
  POKEBALL_EXAMPLE_PLATES,
  aplicarArredondamento,
  calcularOrcamento,
  calcularValorHoraImpressora,
} from "./index.js";

describe("calcularOrcamento — exemplo Poké Ball (PRD seção 7.3)", () => {
  it("reproduz exatamente os custos e o preço direto com margem de 50% sobre venda", () => {
    const res = calcularOrcamento(POKEBALL_EXAMPLE_PLATES, {
      ...DEFAULT_PRICING_PARAMS,
      maoDeObraS: 20 * 60,
      modoLucro: "margem_venda",
      taxaCanalBps: 0,
      taxaFixaCanalCentavos: 0,
      impostoBps: 0,
      margemBps: 5000,
    });

    expect(res.bloqueado).toBe(false);
    expect(res.pesoTotalMg).toBe(168960);
    expect(res.materialCentavos).toBe(1859); // R$ 18,59
    expect(res.energiaCentavos).toBe(153); // R$ 1,53
    expect(res.maquinaCentavos).toBe(1198); // R$ 11,98
    expect(res.riscoCentavos).toBe(321); // R$ 3,21
    expect(res.maoDeObraCentavos).toBe(667); // R$ 6,67
    expect(res.embalagemInsumosCentavos).toBe(300); // R$ 3,00
    expect(res.custoTotalCentavos).toBe(4498); // R$ 44,98
    expect(res.precoSugeridoCentavos).toBe(8996); // R$ 89,96
    expect(res.lucroLiquidoCentavos).toBe(4498); // R$ 44,98
    expect(res.markupPercentual).toBeCloseTo(100, 1);
  });

  it("reproduz exatamente o preço em canal com taxa de 20%", () => {
    const res = calcularOrcamento(POKEBALL_EXAMPLE_PLATES, {
      ...DEFAULT_PRICING_PARAMS,
      maoDeObraS: 20 * 60,
      modoLucro: "margem_venda",
      taxaCanalBps: 2000,
      taxaFixaCanalCentavos: 0,
      impostoBps: 0,
      margemBps: 5000,
    });

    expect(res.bloqueado).toBe(false);
    expect(res.custoTotalCentavos).toBe(4498);
    expect(res.precoSugeridoCentavos).toBe(14993); // R$ 149,93
  });

  it("bloqueia quando taxa + imposto + margem somam 100% ou mais", () => {
    const res = calcularOrcamento(POKEBALL_EXAMPLE_PLATES, {
      ...DEFAULT_PRICING_PARAMS,
      modoLucro: "margem_venda",
      taxaCanalBps: 2500,
      impostoBps: 1500,
      margemBps: 6000,
    });

    expect(res.bloqueado).toBe(true);
    expect(res.precoSugeridoCentavos).toBe(0);
    expect(res.motivoBloqueio).toBeTruthy();
  });

  it("calcula lucro líquido desejado sobre o custo (markup_custo)", () => {
    const placaSimples = [
      {
        nome: "Teste",
        tempoS: 0,
        trocas: 0,
        unidades: 1,
        filamentos: [
          {
            cor: "Preto",
            material: "PLA",
            totalMg: 200000,
            precoRoloCentavos: 10000, // R$ 100/kg -> R$ 20,00 de material
            pesoRoloMg: 1000000,
          },
        ],
      },
    ];

    const res100 = calcularOrcamento(placaSimples, {
      ...DEFAULT_PRICING_PARAMS,
      embalagemInsumosCentavos: 0,
      maoDeObraS: 0,
      riscoFalhaBps: 0,
      modoLucro: "markup_custo",
      margemBps: 10000, // 100% sobre custo
    });
    expect(res100.custoTotalCentavos).toBe(2000);
    expect(res100.precoSugeridoCentavos).toBe(4000);
    expect(res100.lucroLiquidoCentavos).toBe(2000);

    const res50 = calcularOrcamento(placaSimples, {
      ...DEFAULT_PRICING_PARAMS,
      embalagemInsumosCentavos: 0,
      maoDeObraS: 0,
      riscoFalhaBps: 0,
      modoLucro: "markup_custo",
      margemBps: 5000, // 50% sobre custo
    });
    expect(res50.custoTotalCentavos).toBe(2000);
    expect(res50.precoSugeridoCentavos).toBe(3000);
    expect(res50.lucroLiquidoCentavos).toBe(1000);

    // Com taxa de canal de 20%: lucro líquido no bolso ainda deve ser R$ 20,00
    const resCanal = calcularOrcamento(placaSimples, {
      ...DEFAULT_PRICING_PARAMS,
      embalagemInsumosCentavos: 0,
      maoDeObraS: 0,
      riscoFalhaBps: 0,
      taxaCanalBps: 2000,
      modoLucro: "markup_custo",
      margemBps: 10000,
    });
    expect(resCanal.precoSugeridoCentavos).toBe(5000);
    expect(resCanal.lucroLiquidoCentavos).toBe(2000);
  });

  it("calcula depreciação + manutenção por hora da impressora", () => {
    const res = calcularValorHoraImpressora({
      valorPagoCentavos: 350000, // R$ 3.500
      valorResidualCentavos: 50000, // R$ 500
      vidaUtilHoras: 3000,
      manutencaoPorHoraCentavos: 20, // R$ 0,20/h
    });
    expect(res.depreciacaoPorHoraCentavos).toBe(100);
    expect(res.totalPorHoraCentavos).toBe(120);
  });

  it("soma várias mesas antes de aplicar a margem", () => {
    const mesa = POKEBALL_EXAMPLE_PLATES[0]!;
    const res = calcularOrcamento(
      [
        { ...mesa, nome: "Mesa 1" },
        { ...mesa, nome: "Mesa 2" },
      ],
      {
        ...DEFAULT_PRICING_PARAMS,
        maoDeObraS: 0,
        embalagemInsumosCentavos: 0,
        taxaCanalBps: 0,
        impostoBps: 0,
        modoLucro: "margem_venda",
        margemBps: 5000,
      },
    );

    expect(res.mesas).toHaveLength(2);
    expect(res.custoTotalCentavos).toBe((1859 + 153 + 1198 + 321) * 2);
    expect(res.precoSugeridoCentavos).toBe(res.custoTotalCentavos * 2);
  });

  it("respeita preço mínimo e arredondamento", () => {
    expect(aplicarArredondamento(8996, "terminar_90")).toBe(9090);
    expect(aplicarArredondamento(8910, "terminar_90")).toBe(8990);
    expect(aplicarArredondamento(8910, "inteiro_cima")).toBe(9000);
    expect(aplicarArredondamento(8910, "multiplo_5")).toBe(9000);

    const res = calcularOrcamento(POKEBALL_EXAMPLE_PLATES, {
      ...DEFAULT_PRICING_PARAMS,
      precoMinimoCentavos: 12000,
      arredondamento: "terminar_90",
    });

    expect(res.precoSugeridoCentavos).toBe(12090);
  });
});
