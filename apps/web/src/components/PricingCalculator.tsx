"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MARCAS,
  type MarcaId,
  type PlateInput,
  type RoundingMode,
  calcularOrcamento,
  formatBRL,
  formatDuracao,
  formatGramas,
  formatPercentualBps,
  parseNumberBR,
} from "@gestao3d/core";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FilePlus2,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import { getValorHoraImpressora, useAppStore } from "@/lib/store";

interface FilamentForm {
  id: string;
  roloId: string; // id de um rolo cadastrado ou "manual"
  corManual: string;
  materialManual: string;
  precoRoloManual: string;
  pesoRoloManualG: string;
  totalG: string;
  modeloG: string;
  purgaG: string;
  torreG: string;
}

interface PlateForm {
  id: string;
  nome: string;
  impressoraId: string;
  horas: string;
  minutos: string;
  trocas: string;
  unidades: string;
  modoPeso: "mesa" | "unitario";
  mostrarAvancado: boolean;
  filamentos: FilamentForm[];
}

interface ExtraInsumo {
  id: string;
  descricao: string;
  valor: string;
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function toBR(val: number, decimals = 2): string {
  return val.toFixed(decimals).replace(".", ",");
}

function emptyFilament(defaultRoloId = ""): FilamentForm {
  return {
    id: uid("fil"),
    roloId: defaultRoloId,
    corManual: "",
    materialManual: "PLA",
    precoRoloManual: "",
    pesoRoloManualG: "1000",
    totalG: "",
    modeloG: "",
    purgaG: "",
    torreG: "",
  };
}

function emptyPlate(
  index: number,
  defaultImpressoraId: string,
  defaultRoloId: string,
): PlateForm {
  return {
    id: uid("mesa"),
    nome: `Mesa ${index}`,
    impressoraId: defaultImpressoraId,
    horas: "",
    minutos: "",
    trocas: "",
    unidades: "1",
    modoPeso: "mesa",
    mostrarAvancado: false,
    filamentos: [emptyFilament(defaultRoloId)],
  };
}

export function PricingCalculator() {
  const router = useRouter();
  const {
    clientes,
    rolos,
    insumos,
    impressoras,
    canais,
    defaultParams,
    addOrcamento,
  } = useAppStore();

  const rolosDisponiveis = useMemo(
    () => rolos.filter((r) => r.situacao !== "acabado"),
    [rolos],
  );

  const [marcaId, setMarcaId] = useState<MarcaId>("creajoy");
  const [nomeProduto, setNomeProduto] = useState("");
  const [clienteNome, setClienteNome] = useState("");
  const [canalId, setCanalId] = useState("direto");

  const [mesas, setMesas] = useState<PlateForm[]>(() => [
    emptyPlate(1, "", ""),
  ]);

  const [insumosExtras, setInsumosExtras] = useState<ExtraInsumo[]>([]);

  // Parâmetros vindos das Configurações (editáveis localmente na calculadora)
  const [taxaCanalPct, setTaxaCanalPct] = useState("0");
  const [taxaFixaCanal, setTaxaFixaCanal] = useState("0,00");
  const [impostoPct, setImpostoPct] = useState("0");
  const [lucroPct, setLucroPct] = useState("100");
  const [precoMinimo, setPrecoMinimo] = useState("0,00");
  const [arredondamento, setArredondamento] = useState<RoundingMode>("exato");

  // Ajustes avançados de custo (recolhidos por padrão)
  const [mostrarAjustesCusto, setMostrarAjustesCusto] = useState(false);
  const [tarifaKwh, setTarifaKwh] = useState("0,85");
  const [riscoPct, setRiscoPct] = useState("10");
  const [embalagem, setEmbalagem] = useState("3,00");

  const [copiado, setCopiado] = useState(false);

  // Sincroniza defaults vindos das Configurações quando carrega do storage
  useEffect(() => {
    setImpostoPct(String(defaultParams.impostoBps / 100));
    setLucroPct(String(defaultParams.margemBps / 100));
    setTarifaKwh(toBR(defaultParams.tarifaKwhCentavos / 100));
    setRiscoPct(String(defaultParams.riscoFalhaBps / 100));
    setEmbalagem(toBR(defaultParams.embalagemInsumosCentavos / 100));
  }, [defaultParams]);

  // Define impressora padrão na mesa 1 quando hidratar
  useEffect(() => {
    const primeiraImp = impressoras[0]?.id ?? "";
    if (!primeiraImp) return;
    setMesas((prev) =>
      prev.map((m) => (m.impressoraId ? m : { ...m, impressoraId: primeiraImp })),
    );
  }, [impressoras]);

  const totalInsumosExtrasCentavos = useMemo(
    () =>
      insumosExtras.reduce(
        (acc, item) => acc + Math.max(0, Math.round(parseNumberBR(item.valor) * 100)),
        0,
      ),
    [insumosExtras],
  );

  const embalagemCentavos = Math.max(
    0,
    Math.round(parseNumberBR(embalagem) * 100),
  );

  // Calcula usando a impressora selecionada na primeira mesa (ou somando por mesa se houver várias impressoras)
  const calc = useMemo(() => {
    let temAlgumDado = false;
    let tempoTotalS = 0;
    let pesoTotalMg = 0;
    let totalUnidades = 0;
    let materialCentavos = 0;
    let energiaCentavos = 0;
    let maquinaCentavos = 0;
    let riscoCentavos = 0;

    const tarifaCents = Math.max(0, Math.round(parseNumberBR(tarifaKwh) * 100));
    const riscoBps = Math.min(
      10000,
      Math.max(0, Math.round(parseNumberBR(riscoPct) * 100)),
    );

    const platesForPricing: PlateInput[] = mesas.map((m) => {
      const imp =
        impressoras.find((i) => i.id === m.impressoraId) ?? impressoras[0];
      const potenciaW = imp?.potenciaMediaW ?? 150;
      const valorHoraCents = imp ? getValorHoraImpressora(imp) : 100;

      const h = Math.max(0, parseNumberBR(m.horas));
      const min = Math.max(0, parseNumberBR(m.minutos));
      const tempoS = Math.round((h * 60 + min) * 60);
      if (tempoS > 0) temAlgumDado = true;

      const unidades = Math.max(1, Math.round(parseNumberBR(m.unidades) || 1));
      const trocas = Math.max(0, Math.round(parseNumberBR(m.trocas)));

      const filamentos = m.filamentos.map((f) => {
        const gInformado = Math.max(0, parseNumberBR(f.totalG));
        const g = m.modoPeso === "unitario" ? gInformado * unidades : gInformado;
        if (g > 0) temAlgumDado = true;
        const totalMg = Math.round(g * 1000);

        if (f.roloId && f.roloId !== "manual") {
          const rolo = rolos.find((r) => r.id === f.roloId);
          return {
            cor: rolo?.cor ?? "Filamento",
            material: rolo?.material ?? "PLA",
            totalMg,
            precoRoloCentavos: rolo?.precoCentavos ?? 0,
            pesoRoloMg: (rolo?.pesoNominalG ?? 1000) * 1000,
          };
        }

        return {
          cor: f.corManual.trim() || "Manual",
          material: f.materialManual || "PLA",
          totalMg,
          precoRoloCentavos: Math.max(
            0,
            Math.round(parseNumberBR(f.precoRoloManual) * 100),
          ),
          pesoRoloMg: Math.max(
            1000,
            Math.round((parseNumberBR(f.pesoRoloManualG) || 1000) * 1000),
          ),
        };
      });

      const sub = calcularOrcamento(
        [{ nome: m.nome, tempoS, trocas, unidades, filamentos }],
        {
          potenciaMediaW: potenciaW,
          tarifaKwhCentavos: tarifaCents,
          valorHoraMaquinaCentavos: valorHoraCents,
          riscoFalhaBps: riscoBps,
          maoDeObraS: 0,
          valorHoraTrabalhoCentavos: 0,
          embalagemInsumosCentavos: 0,
          taxaCanalBps: 0,
          taxaFixaCanalCentavos: 0,
          impostoBps: 0,
          margemBps: 0,
          modoLucro: "markup_custo",
          precoMinimoCentavos: 0,
          arredondamento: "exato",
        },
      );

      tempoTotalS += tempoS;
      pesoTotalMg += sub.pesoTotalMg;
      totalUnidades += unidades;
      materialCentavos += sub.materialCentavos;
      energiaCentavos += sub.energiaCentavos;
      maquinaCentavos += sub.maquinaCentavos;
      riscoCentavos += sub.riscoCentavos;

      return { nome: m.nome, tempoS, trocas, unidades, filamentos };
    });

    const custoTotalCentavos =
      materialCentavos +
      energiaCentavos +
      maquinaCentavos +
      riscoCentavos +
      embalagemCentavos +
      totalInsumosExtrasCentavos;

    const taxaCanalBps = Math.min(
      10000,
      Math.max(0, Math.round(parseNumberBR(taxaCanalPct) * 100)),
    );
    const taxaFixaCents = Math.max(
      0,
      Math.round(parseNumberBR(taxaFixaCanal) * 100),
    );
    const impostoBps = Math.min(
      10000,
      Math.max(0, Math.round(parseNumberBR(impostoPct) * 100)),
    );
    const lucroBps = Math.min(
      100000,
      Math.max(0, Math.round(parseNumberBR(lucroPct) * 100)),
    );
    const precoMinCents = Math.max(
      0,
      Math.round(parseNumberBR(precoMinimo) * 100),
    );

    const somaTaxasBps = taxaCanalBps + impostoBps;
    const denominadorBps = 10000 - somaTaxasBps;
    const bloqueado = denominadorBps <= 0;

    let precoSugeridoCentavos = 0;
    let taxaCanalValorCentavos = 0;
    let impostoValorCentavos = 0;
    let lucroLiquidoCentavos = 0;
    let margemEfetivaBps = 0;

    if (!bloqueado && custoTotalCentavos > 0) {
      const lucroDesejadoCentavos = Math.round(
        (custoTotalCentavos * lucroBps) / 10000,
      );
      const bruto = Math.round(
        ((custoTotalCentavos + lucroDesejadoCentavos + taxaFixaCents) * 10000) /
          denominadorBps,
      );
      const comMinimo = Math.max(bruto, precoMinCents);

      if (arredondamento === "inteiro_cima") {
        precoSugeridoCentavos = Math.ceil(comMinimo / 100) * 100;
      } else if (arredondamento === "multiplo_5") {
        precoSugeridoCentavos = Math.ceil(comMinimo / 500) * 500;
      } else if (arredondamento === "terminar_90") {
        const reais = Math.floor(comMinimo / 100);
        const cand = reais * 100 + 90;
        precoSugeridoCentavos = cand >= comMinimo ? cand : (reais + 1) * 100 + 90;
      } else {
        precoSugeridoCentavos = comMinimo;
      }

      taxaCanalValorCentavos = Math.round(
        (precoSugeridoCentavos * taxaCanalBps) / 10000,
      );
      impostoValorCentavos = Math.round(
        (precoSugeridoCentavos * impostoBps) / 10000,
      );
      lucroLiquidoCentavos =
        precoSugeridoCentavos -
        custoTotalCentavos -
        taxaFixaCents -
        taxaCanalValorCentavos -
        impostoValorCentavos;
      margemEfetivaBps =
        precoSugeridoCentavos > 0
          ? Math.round((lucroLiquidoCentavos * 10000) / precoSugeridoCentavos)
          : 0;
    }

    return {
      temAlgumDado,
      platesForPricing,
      tempoTotalS,
      pesoTotalMg,
      totalUnidades,
      materialCentavos,
      energiaCentavos,
      maquinaCentavos,
      riscoCentavos,
      embalagemCentavos,
      extrasCentavos: totalInsumosExtrasCentavos,
      custoTotalCentavos,
      bloqueado,
      precoSugeridoCentavos,
      precoPorUnidadeCentavos:
        totalUnidades > 0
          ? Math.round(precoSugeridoCentavos / totalUnidades)
          : 0,
      taxaCanalValorCentavos,
      taxaFixaCanalCentavos: taxaFixaCents,
      impostoValorCentavos,
      lucroLiquidoCentavos,
      margemEfetivaBps,
      impostoBps,
      lucroBps,
    };
  }, [
    mesas,
    impressoras,
    rolos,
    tarifaKwh,
    riscoPct,
    embalagemCentavos,
    totalInsumosExtrasCentavos,
    taxaCanalPct,
    taxaFixaCanal,
    impostoPct,
    lucroPct,
    precoMinimo,
    arredondamento,
  ]);

  const comparativoCanais = useMemo(() => {
    return canais.slice(0, 4).map((c) => {
      const denom = 10000 - (c.taxaBps + calc.impostoBps);
      if (denom <= 0 || calc.custoTotalCentavos <= 0) {
        return { canal: c, preco: 0 };
      }
      const lucroDesejado = Math.round(
        (calc.custoTotalCentavos * calc.lucroBps) / 10000,
      );
      const preco = Math.round(
        ((calc.custoTotalCentavos + lucroDesejado + c.taxaFixaCentavos) * 10000) /
          denom,
      );
      return { canal: c, preco };
    });
  }, [canais, calc.custoTotalCentavos, calc.impostoBps, calc.lucroBps]);

  const marcaAtual = MARCAS.find((m) => m.id === marcaId) ?? MARCAS[0];

  function handleSelectCanal(id: string) {
    setCanalId(id);
    const canal = canais.find((c) => c.id === id);
    if (!canal) return;
    setTaxaCanalPct(String(canal.taxaBps / 100));
    setTaxaFixaCanal(toBR(canal.taxaFixaCentavos / 100));
  }

  function handleLimpar() {
    setNomeProduto("");
    setClienteNome("");
    setMesas([emptyPlate(1, impressoras[0]?.id ?? "", "")]);
    setInsumosExtras([]);
  }

  function updateMesa(id: string, patch: Partial<PlateForm>) {
    setMesas((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function addMesa() {
    setMesas((prev) => [
      ...prev,
      emptyPlate(prev.length + 1, impressoras[0]?.id ?? "", ""),
    ]);
  }

  function removeMesa(id: string) {
    setMesas((prev) => (prev.length <= 1 ? prev : prev.filter((m) => m.id !== id)));
  }

  function addFilamento(mesaId: string) {
    setMesas((prev) =>
      prev.map((m) =>
        m.id === mesaId
          ? { ...m, filamentos: [...m.filamentos, emptyFilament("")] }
          : m,
      ),
    );
  }

  function removeFilamento(mesaId: string, filId: string) {
    setMesas((prev) =>
      prev.map((m) => {
        if (m.id !== mesaId || m.filamentos.length <= 1) return m;
        return { ...m, filamentos: m.filamentos.filter((f) => f.id !== filId) };
      }),
    );
  }

  function updateFilamento(
    mesaId: string,
    filId: string,
    patch: Partial<FilamentForm>,
  ) {
    setMesas((prev) =>
      prev.map((m) => {
        if (m.id !== mesaId) return m;
        return {
          ...m,
          filamentos: m.filamentos.map((f) => {
            if (f.id !== filId) return f;
            const next = { ...f, ...patch };
            if (
              patch.modeloG !== undefined ||
              patch.purgaG !== undefined ||
              patch.torreG !== undefined
            ) {
              const soma =
                parseNumberBR(next.modeloG) +
                parseNumberBR(next.purgaG) +
                parseNumberBR(next.torreG);
              next.totalG = toBR(soma);
            }
            return next;
          }),
        };
      }),
    );
  }

  function addInsumoExtra() {
    setInsumosExtras((prev) => [...prev, { id: uid("ext"), descricao: "", valor: "" }]);
  }

  function updateInsumoExtra(id: string, patch: Partial<ExtraInsumo>) {
    setInsumosExtras((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    );
  }

  function removeInsumoExtra(id: string) {
    setInsumosExtras((prev) => prev.filter((i) => i.id !== id));
  }

  function handleGerarOrcamento() {
    if (!calc.temAlgumDado || calc.bloqueado) return;
    const clienteMatch = clientes.find(
      (c) => c.nome.toLowerCase() === clienteNome.trim().toLowerCase(),
    );
    const extrasResumo = insumosExtras
      .filter((i) => i.descricao.trim())
      .map((i) => `${i.descricao.trim()} (R$ ${i.valor || "0"})`)
      .join(", ");

    addOrcamento({
      marcaId,
      clienteId: clienteMatch?.id ?? null,
      clienteNome: clienteNome.trim(),
      canalId,
      produtoNome: nomeProduto.trim() || "Peça personalizada 3D",
      unidades: calc.totalUnidades,
      situacao: "rascunho",
      custoCentavos: calc.custoTotalCentavos,
      precoCentavos: calc.precoSugeridoCentavos,
      pesoTotalMg: calc.pesoTotalMg,
      tempoTotalS: calc.tempoTotalS,
      validadeDias: 7,
      observacoes: extrasResumo ? `Incluso: ${extrasResumo}` : "",
    });
    router.push("/orcamentos");
  }

  async function handleCopyClient() {
    if (!calc.temAlgumDado || calc.bloqueado) return;
    const titulo = nomeProduto.trim() || "Peça personalizada em impressão 3D";
    const unidadesTxt =
      calc.totalUnidades > 1
        ? ` (${calc.totalUnidades} un. — ${formatBRL(calc.precoPorUnidadeCentavos)}/un.)`
        : "";
    const texto = [
      `*Orçamento — ${marcaAtual.nome}*`,
      `Produto: ${titulo}${unidadesTxt}`,
      `Valor: *${formatBRL(calc.precoSugeridoCentavos)}*`,
      "",
      "Validade: 7 dias.",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // ignora
    }
  }

  return (
    <div style={{ backgroundColor: "var(--bg)" }}>
      {/* Topo da página */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6">
        <div>
          <h1 className="text-xl font-bold leading-tight">Calculadora de Preço</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Rápida e direta: informe tempo, peso e cor. Os custos da máquina e padrões vêm dos seus cadastros.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex rounded-lg border p-0.5"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface)",
            }}
          >
            {MARCAS.map((m) => {
              const active = m.id === marcaId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMarcaId(m.id)}
                  className="min-h-[32px] rounded-md px-3 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? m.corPrimaria : "transparent",
                    color: active ? "#0B111E" : "var(--text-muted)",
                  }}
                >
                  {m.nome}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleLimpar}
            className="btn-secondary text-xs min-h-[36px]"
          >
            Limpar
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Esquerda: Formulário enxuto */}
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {/* 1. Produto e cliente */}
            <section className="card p-4 sm:p-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  Produto (opcional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex.: Chaveiro, suporte, boneco..."
                  value={nomeProduto}
                  onChange={(e) => setNomeProduto(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  Cliente (selecione ou digite um nome)
                </label>
                <input
                  type="text"
                  list="clientes-lista"
                  className="input-field"
                  placeholder="Selecione ou digite..."
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                />
                <datalist id="clientes-lista">
                  {clientes.map((c) => (
                    <option key={c.id} value={c.nome} />
                  ))}
                </datalist>
              </div>
            </section>

            {/* 2. Mesas */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4" style={{ color: "var(--primary)" }} />
                  <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    Impressão (por mesa)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addMesa}
                  className="btn-secondary text-xs min-h-[36px]"
                >
                  <Plus className="h-4 w-4" />
                  Nova mesa
                </button>
              </div>

              {mesas.map((mesa) => {
                const impSelecionada =
                  impressoras.find((i) => i.id === mesa.impressoraId) ??
                  impressoras[0];
                return (
                  <div key={mesa.id} className="card p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        className="input-field font-semibold max-w-[180px]"
                        value={mesa.nome}
                        onChange={(e) => updateMesa(mesa.id, { nome: e.target.value })}
                      />
                      <select
                        className="input-field flex-1 min-w-[200px]"
                        value={mesa.impressoraId}
                        onChange={(e) =>
                          updateMesa(mesa.id, { impressoraId: e.target.value })
                        }
                      >
                        {impressoras.map((imp) => (
                          <option key={imp.id} value={imp.id}>
                            {imp.nome} — {imp.potenciaMediaW}W ·{" "}
                            {formatBRL(getValorHoraImpressora(imp))}/h
                          </option>
                        ))}
                      </select>
                      {mesas.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMesa(mesa.id)}
                          className="btn-secondary px-3 min-h-[44px]"
                          style={{ color: "var(--error)" }}
                          aria-label="Remover mesa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Tempo e unidades */}
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                          Horas
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field tabular-nums"
                          placeholder="0"
                          value={mesa.horas}
                          onChange={(e) => updateMesa(mesa.id, { horas: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                          Minutos
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field tabular-nums"
                          placeholder="0"
                          value={mesa.minutos}
                          onChange={(e) =>
                            updateMesa(mesa.id, { minutos: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                          Unidades
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field tabular-nums"
                          value={mesa.unidades}
                          onChange={(e) =>
                            updateMesa(mesa.id, { unidades: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    {/* Filamentos */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                            Filamento(s)
                          </span>
                          <div
                            className="inline-flex rounded-md border p-0.5 text-[11px]"
                            style={{
                              borderColor: "var(--border)",
                              backgroundColor: "var(--bg)",
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateMesa(mesa.id, { modoPeso: "mesa" })
                              }
                              className="rounded px-2 py-0.5 font-medium cursor-pointer"
                              style={{
                                backgroundColor:
                                  mesa.modoPeso === "mesa"
                                    ? "var(--primary)"
                                    : "transparent",
                                color:
                                  mesa.modoPeso === "mesa"
                                    ? "#0B111E"
                                    : "var(--text-muted)",
                              }}
                            >
                              Total da mesa
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateMesa(mesa.id, { modoPeso: "unitario" })
                              }
                              className="rounded px-2 py-0.5 font-medium cursor-pointer"
                              style={{
                                backgroundColor:
                                  mesa.modoPeso === "unitario"
                                    ? "var(--primary)"
                                    : "transparent",
                                color:
                                  mesa.modoPeso === "unitario"
                                    ? "#0B111E"
                                    : "var(--text-muted)",
                              }}
                            >
                              Por unidade
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addFilamento(mesa.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                          style={{ color: "var(--primary)" }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Adicionar cor
                        </button>
                      </div>

                      {mesa.filamentos.map((fil) => (
                        <div
                          key={fil.id}
                          className="rounded-lg border p-3 space-y-2.5"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: "var(--surface-elevated)",
                          }}
                        >
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                            <div className="sm:col-span-7">
                              <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                                Rolo cadastrado
                              </label>
                              <select
                                className="input-field"
                                value={fil.roloId}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    roloId: e.target.value,
                                  })
                                }
                              >
                                <option value="">Selecione um filamento...</option>
                                {rolosDisponiveis.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.cor} · {r.material} · {r.marca} (
                                    {formatBRL(r.precoCentavos)}/{r.pesoNominalG}g)
                                  </option>
                                ))}
                                <option value="manual">
                                  Outro (informar preço manual)
                                </option>
                              </select>
                            </div>
                            <div className="sm:col-span-4">
                              <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                                {mesa.modoPeso === "unitario"
                                  ? "Peso por unidade (g)"
                                  : "Peso na mesa (g)"}
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                className="input-field tabular-nums font-semibold"
                                placeholder={
                                  mesa.modoPeso === "unitario"
                                    ? "Por peça"
                                    : "Total da mesa"
                                }
                                value={fil.totalG}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    totalG: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              {mesa.filamentos.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeFilamento(mesa.id, fil.id)}
                                  className="flex h-[44px] w-[44px] items-center justify-center rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor: "var(--border)",
                                    color: "var(--error)",
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {fil.roloId === "manual" && (
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                              <input
                                className="input-field"
                                placeholder="Cor"
                                value={fil.corManual}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    corManual: e.target.value,
                                  })
                                }
                              />
                              <select
                                className="input-field"
                                value={fil.materialManual}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    materialManual: e.target.value,
                                  })
                                }
                              >
                                <option value="PLA">PLA</option>
                                <option value="PETG">PETG</option>
                                <option value="ABS">ABS</option>
                                <option value="TPU">TPU</option>
                              </select>
                              <input
                                inputMode="decimal"
                                className="input-field tabular-nums"
                                placeholder="Rolo (R$)"
                                value={fil.precoRoloManual}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    precoRoloManual: e.target.value,
                                  })
                                }
                              />
                              <input
                                inputMode="numeric"
                                className="input-field tabular-nums"
                                placeholder="Peso rolo (g)"
                                value={fil.pesoRoloManualG}
                                onChange={(e) =>
                                  updateFilamento(mesa.id, fil.id, {
                                    pesoRoloManualG: e.target.value,
                                  })
                                }
                              />
                            </div>
                          )}

                          {mesa.mostrarAvancado && (
                            <div className="grid grid-cols-3 gap-2 pt-1">
                              <div>
                                <label className="mb-1 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                                  Modelo (g)
                                </label>
                                <input
                                  inputMode="decimal"
                                  className="input-field tabular-nums min-h-[38px]"
                                  value={fil.modeloG}
                                  onChange={(e) =>
                                    updateFilamento(mesa.id, fil.id, {
                                      modeloG: e.target.value,
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                                  Purga (g)
                                </label>
                                <input
                                  inputMode="decimal"
                                  className="input-field tabular-nums min-h-[38px]"
                                  value={fil.purgaG}
                                  onChange={(e) =>
                                    updateFilamento(mesa.id, fil.id, {
                                      purgaG: e.target.value,
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                                  Torre (g)
                                </label>
                                <input
                                  inputMode="decimal"
                                  className="input-field tabular-nums min-h-[38px]"
                                  value={fil.torreG}
                                  onChange={(e) =>
                                    updateFilamento(mesa.id, fil.id, {
                                      torreG: e.target.value,
                                    })
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Toggle detalhes avançados do fatiador */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateMesa(mesa.id, {
                            mostrarAvancado: !mesa.mostrarAvancado,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs cursor-pointer"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {mesa.mostrarAvancado ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        Detalhes do fatiador (trocas, purga, torre) — opcional
                      </button>
                      {impSelecionada && (
                        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          Usando {impSelecionada.potenciaMediaW}W ·{" "}
                          {formatBRL(getValorHoraImpressora(impSelecionada))}/h
                        </span>
                      )}
                    </div>

                    {mesa.mostrarAvancado && (
                      <div className="max-w-[160px]">
                        <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                          Nº de trocas de cor
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field tabular-nums min-h-[38px]"
                          placeholder="0"
                          value={mesa.trocas}
                          onChange={(e) =>
                            updateMesa(mesa.id, { trocas: e.target.value })
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            {/* 3. Insumos extras */}
            <section className="card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    Insumos extras (opcional)
                  </h2>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Ex.: 2 ímãs, argola de chaveiro, fita dupla face...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addInsumoExtra}
                  className="btn-secondary text-xs min-h-[36px]"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar insumo
                </button>
              </div>

              <datalist id="insumos-lista">
                {insumos.map((ins) => (
                  <option key={ins.id} value={ins.nome} />
                ))}
              </datalist>

              {insumosExtras.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2.5 items-end"
                >
                  <div className="col-span-7 sm:col-span-8">
                    <label
                      className="mb-1 block text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Insumo / Descrição (selecione ou digite)
                    </label>
                    <input
                      type="text"
                      list="insumos-lista"
                      className="input-field"
                      placeholder="Ex.: 2 ímãs, jornal, argola chaveiro..."
                      value={item.descricao}
                      onChange={(e) => {
                        const texto = e.target.value;
                        const match = insumos.find(
                          (i) => i.nome.toLowerCase() === texto.trim().toLowerCase(),
                        );
                        updateInsumoExtra(item.id, {
                          descricao: texto,
                          ...(match && match.custoUnitarioCentavos > 0
                            ? { valor: toBR(match.custoUnitarioCentavos / 100) }
                            : {}),
                        });
                      }}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <label
                      className="mb-1 block text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Valor (R$)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="input-field tabular-nums"
                      placeholder="0,00"
                      value={item.valor}
                      onChange={(e) =>
                        updateInsumoExtra(item.id, { valor: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeInsumoExtra(item.id)}
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg border cursor-pointer"
                      style={{
                        borderColor: "var(--border)",
                        color: "var(--error)",
                      }}
                      aria-label="Remover insumo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Resumo discreto dos custos vindos das Configurações */}
              <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: "var(--border)" }}>
                <span className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                  Padrões ativos: Energia R$ {tarifaKwh}/kWh · Risco {riscoPct}% · Embalagem R$ {embalagem}
                </span>
                <button
                  type="button"
                  onClick={() => setMostrarAjustesCusto((v) => !v)}
                  className="text-xs font-medium cursor-pointer"
                  style={{ color: "var(--primary)" }}
                >
                  {mostrarAjustesCusto ? "Fechar ajustes" : "Ajustar neste cálculo"}
                </button>
              </div>

              {mostrarAjustesCusto && (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div>
                    <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Energia (R$/kWh)
                    </label>
                    <input
                      inputMode="decimal"
                      className="input-field tabular-nums min-h-[38px]"
                      value={tarifaKwh}
                      onChange={(e) => setTarifaKwh(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Risco (%)
                    </label>
                    <input
                      inputMode="decimal"
                      className="input-field tabular-nums min-h-[38px]"
                      value={riscoPct}
                      onChange={(e) => setRiscoPct(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Embalagem (R$)
                    </label>
                    <input
                      inputMode="decimal"
                      className="input-field tabular-nums min-h-[38px]"
                      value={embalagem}
                      onChange={(e) => setEmbalagem(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* 4. Canal, imposto e lucro desejado */}
            <section className="card p-4 sm:p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                Canal, imposto e lucro desejado
              </h2>

              <div className="flex flex-wrap gap-2">
                {canais.map((c) => {
                  const active = c.id === canalId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCanal(c.id)}
                      className="min-h-[38px] rounded-lg border px-3 text-xs font-semibold cursor-pointer"
                      style={{
                        borderColor: active ? "var(--primary)" : "var(--border)",
                        backgroundColor: active
                          ? "color-mix(in srgb, var(--primary) 16%, transparent)"
                          : "var(--bg)",
                        color: active ? "var(--text)" : "var(--text-muted)",
                      }}
                    >
                      {c.nome}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                    Imposto (%)
                  </label>
                  <input
                    inputMode="decimal"
                    className="input-field tabular-nums"
                    value={impostoPct}
                    onChange={(e) => setImpostoPct(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--success)" }}>
                    Lucro desejado (%)
                  </label>
                  <input
                    inputMode="decimal"
                    className="input-field tabular-nums font-semibold"
                    value={lucroPct}
                    onChange={(e) => setLucroPct(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                    Preço mín. (R$)
                  </label>
                  <input
                    inputMode="decimal"
                    className="input-field tabular-nums"
                    value={precoMinimo}
                    onChange={(e) => setPrecoMinimo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
                    Arredondar
                  </label>
                  <select
                    className="input-field"
                    value={arredondamento}
                    onChange={(e) =>
                      setArredondamento(e.target.value as RoundingMode)
                    }
                  >
                    <option value="exato">Exato</option>
                    <option value="terminar_90">Terminar ,90</option>
                    <option value="inteiro_cima">Inteiro acima</option>
                    <option value="multiplo_5">Múltiplo R$ 5</option>
                  </select>
                </div>
              </div>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Lucro sobre o custo: <strong>100%</strong> = se o custo for R$ 20, você põe R$ 20 líquidos no bolso (mesmo vendendo com taxa de canal).
              </p>
            </section>
          </div>

          {/* Direita: Resultado */}
          <aside className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-16 space-y-4">
              <div className="card p-5 space-y-4">
                {calc.bloqueado ? (
                  <div
                    className="rounded-lg border p-4 flex items-start gap-2.5"
                    style={{
                      borderColor: "var(--error)",
                      backgroundColor: "color-mix(in srgb, var(--error) 12%, transparent)",
                    }}
                  >
                    <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "var(--error)" }} />
                    <p className="text-xs">
                      Taxa do canal + imposto atingiram 100% ou mais. Reduza um dos percentuais.
                    </p>
                  </div>
                ) : (
                  <div
                    className="rounded-lg p-4 space-y-1"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--primary) 12%, var(--surface-elevated))",
                      border: "1px solid color-mix(in srgb, var(--primary) 35%, transparent)",
                    }}
                  >
                    <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                      Preço de venda
                    </p>
                    <p
                      className="text-4xl font-bold tabular-nums"
                      style={{ color: "var(--primary)" }}
                    >
                      {calc.temAlgumDado ? formatBRL(calc.precoSugeridoCentavos) : "R$ 0,00"}
                    </p>
                    {calc.temAlgumDado && calc.totalUnidades > 1 && (
                      <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                        {formatBRL(calc.precoPorUnidadeCentavos)}/un. ({calc.totalUnidades} un.)
                      </p>
                    )}
                    {calc.temAlgumDado && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs tabular-nums">
                        <span style={{ color: "var(--success)" }}>
                          Lucro no bolso:{" "}
                          <strong>{formatBRL(calc.lucroLiquidoCentavos)}</strong>
                        </span>
                        <span style={{ color: "var(--text-muted)" }}>
                          Margem s/ venda:{" "}
                          <strong style={{ color: "var(--text)" }}>
                            {formatPercentualBps(calc.margemEfetivaBps)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {!calc.temAlgumDado ? (
                  <p className="text-xs text-center py-2" style={{ color: "var(--text-muted)" }}>
                    Informe o tempo ou o peso do filamento para ver o cálculo.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="rounded-lg p-2" style={{ backgroundColor: "var(--surface-elevated)" }}>
                        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Peso total</p>
                        <p className="text-xs font-semibold tabular-nums">{formatGramas(calc.pesoTotalMg)}</p>
                      </div>
                      <div className="rounded-lg p-2" style={{ backgroundColor: "var(--surface-elevated)" }}>
                        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Tempo total</p>
                        <p className="text-xs font-semibold tabular-nums">{formatDuracao(calc.tempoTotalS)}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs tabular-nums">
                      <Row label="Material (filamento)" value={calc.materialCentavos} />
                      <Row label="Energia elétrica" value={calc.energiaCentavos} />
                      <Row label="Máquina (depreciação/manut.)" value={calc.maquinaCentavos} />
                      <Row label="Risco de falha" value={calc.riscoCentavos} />
                      <Row label="Embalagem padrão" value={calc.embalagemCentavos} />
                      {calc.extrasCentavos > 0 && (
                        <Row label="Insumos extras" value={calc.extrasCentavos} />
                      )}
                      <div
                        className="flex justify-between border-t pt-2 text-sm font-bold"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <span>Custo total</span>
                        <span>{formatBRL(calc.custoTotalCentavos)}</span>
                      </div>
                      {(calc.taxaCanalValorCentavos > 0 ||
                        calc.taxaFixaCanalCentavos > 0 ||
                        calc.impostoValorCentavos > 0) && (
                        <div className="border-t pt-2 space-y-1" style={{ borderColor: "var(--border)" }}>
                          <Row label="Taxa canal (%)" value={calc.taxaCanalValorCentavos} />
                          <Row label="Taxa fixa" value={calc.taxaFixaCanalCentavos} />
                          <Row label="Imposto" value={calc.impostoValorCentavos} />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={calc.bloqueado}
                        onClick={handleGerarOrcamento}
                        className="btn-primary w-full text-xs disabled:opacity-50"
                      >
                        <FilePlus2 className="h-4 w-4" />
                        Gerar orçamento (link + PDF)
                      </button>
                      <button
                        type="button"
                        disabled={calc.bloqueado}
                        onClick={handleCopyClient}
                        className="btn-secondary w-full text-xs disabled:opacity-50"
                      >
                        {copiado ? (
                          <>
                            <Check className="h-4 w-4" /> Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" /> Copiar preço p/ cliente
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {calc.temAlgumDado && (
                <div className="card p-4 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    Preço por canal (mesmo lucro no bolso)
                  </h3>
                  <div className="space-y-1.5 text-xs tabular-nums">
                    {comparativoCanais.map(({ canal, preco }) => (
                      <div
                        key={canal.id}
                        className="flex items-center justify-between rounded-md px-2.5 py-1.5"
                        style={{
                          backgroundColor:
                            canal.id === canalId
                              ? "color-mix(in srgb, var(--primary) 16%, transparent)"
                              : "var(--surface-elevated)",
                        }}
                      >
                        <span>
                          {canal.nome} ({formatPercentualBps(canal.taxaBps)}
                          {canal.taxaFixaCentavos > 0
                            ? ` + ${formatBRL(canal.taxaFixaCentavos)}`
                            : ""}
                          )
                        </span>
                        <strong>{preco > 0 ? formatBRL(preco) : "—"}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between">
      <span style={{ color: "var(--text-muted)" }}>{label}</span>
      <span className="font-medium">{formatBRL(value)}</span>
    </div>
  );
}
