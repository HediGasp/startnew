"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  DEFAULT_CANAIS,
  DEFAULT_PRICING_PARAMS,
  calcularValorHoraImpressora,
  type CanalPreset,
  type MarcaId,
  type PricingParams,
} from "@gestao3d/core";

export type MarcaFilter = "todas" | MarcaId;

export type OrcamentoSituacao =
  | "rascunho"
  | "enviado"
  | "aprovado"
  | "recusado"
  | "vencido";

export type MotivoRecusa = "preco" | "prazo" | "sumiu" | "outro";

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  instagram: string;
  canalId: string;
  tipo: "prospecto" | "cliente";
  notas: string;
  criadoEm: string;
}

export type RoloSituacao = "lacrado" | "aberto" | "acabado";

export interface RoloHistoricoItem {
  dataHora: string;
  de: RoloSituacao | null;
  para: RoloSituacao;
}

export interface Rolo {
  id: string;
  material: string;
  cor: string;
  marca: string;
  pesoNominalG: number;
  precoCentavos: number;
  situacao: RoloSituacao;
  dataCompra: string;
  criadoEm?: string;
  abertoEm?: string;
  encerradoEm?: string;
  historico?: RoloHistoricoItem[];
}

export interface Insumo {
  id: string;
  nome: string;
  unidade: string;
  quantidade: number;
  minimo: number;
  custoUnitarioCentavos: number;
}

export interface Orcamento {
  id: string;
  numero: number;
  token: string;
  marcaId: MarcaId;
  clienteId: string | null;
  clienteNome: string;
  canalId: string;
  produtoNome: string;
  unidades: number;
  situacao: OrcamentoSituacao;
  motivoRecusa?: MotivoRecusa;
  custoCentavos: number;
  precoCentavos: number;
  pesoTotalMg: number;
  tempoTotalS: number;
  validadeDias: number;
  criadoEm: string;
  enviadoEm?: string;
  observacoes: string;
}

export interface Impressora {
  id: string;
  nome: string;
  modelo: string;
  potenciaMediaW: number;
  potenciaPicoW: number;
  valorPagoCentavos: number;
  valorResidualCentavos: number;
  vidaUtilHoras: number;
  manutencaoPorHoraCentavos: number;
  ativa: boolean;
}

export function getValorHoraImpressora(imp: Impressora): number {
  return calcularValorHoraImpressora({
    valorPagoCentavos: imp.valorPagoCentavos,
    valorResidualCentavos: imp.valorResidualCentavos,
    vidaUtilHoras: imp.vidaUtilHoras,
    manutencaoPorHoraCentavos: imp.manutencaoPorHoraCentavos,
  }).totalPorHoraCentavos;
}

interface AppState {
  clientes: Cliente[];
  rolos: Rolo[];
  insumos: Insumo[];
  orcamentos: Orcamento[];
  canais: CanalPreset[];
  impressoras: Impressora[];
  defaultParams: PricingParams;
  nextOrcNumero: number;
}

const STORAGE_KEY = "gestao3d:app_state:v2";

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeToken() {
  return (
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 10)
  );
}

const INITIAL_STATE: AppState = {
  clientes: [],
  rolos: [
    {
      id: "rolo-1",
      material: "PLA",
      cor: "Branco",
      marca: "Padrão",
      pesoNominalG: 1000,
      precoCentavos: 11000,
      situacao: "aberto",
      dataCompra: new Date().toISOString().slice(0, 10),
    },
    {
      id: "rolo-2",
      material: "PLA",
      cor: "Preto",
      marca: "Padrão",
      pesoNominalG: 1000,
      precoCentavos: 11000,
      situacao: "aberto",
      dataCompra: new Date().toISOString().slice(0, 10),
    },
  ],
  insumos: [
    {
      id: "ins-1",
      nome: "Caixa papelão envio P",
      unidade: "un",
      quantidade: 10,
      minimo: 5,
      custoUnitarioCentavos: 250,
    },
  ],
  orcamentos: [],
  canais: DEFAULT_CANAIS,
  impressoras: [
    {
      id: "imp-sparkx",
      nome: "SPARKX i7 #1",
      modelo: "Creality SPARKX i7 + CFS Lite",
      potenciaMediaW: 200,
      potenciaPicoW: 700,
      valorPagoCentavos: 350000, // R$ 3.500,00 (ajuste com o valor real pago)
      valorResidualCentavos: 50000, // R$ 500,00
      vidaUtilHoras: 3000,
      manutencaoPorHoraCentavos: 20, // R$ 0,20/h
      ativa: true,
    },
  ],
  defaultParams: DEFAULT_PRICING_PARAMS,
  nextOrcNumero: 1001,
};

interface AppStoreContextValue extends AppState {
  hydrated: boolean;
  marcaFilter: MarcaFilter;
  setMarcaFilter: (m: MarcaFilter) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;

  // Clientes
  addCliente: (c: Omit<Cliente, "id" | "criadoEm">) => Cliente;
  updateCliente: (id: string, patch: Partial<Cliente>) => void;
  deleteCliente: (id: string) => void;

  // Rolos (lacrado / aberto / acabado)
  addRolo: (r: Omit<Rolo, "id">) => Rolo;
  updateRolo: (id: string, patch: Partial<Rolo>) => void;
  moverRolo: (id: string, para: RoloSituacao) => void;
  deleteRolo: (id: string) => void;

  // Insumos
  addInsumo: (i: Omit<Insumo, "id">) => void;
  ajustarInsumo: (id: string, delta: number) => void;
  deleteInsumo: (id: string) => void;

  // Orçamentos
  addOrcamento: (
    o: Omit<Orcamento, "id" | "numero" | "token" | "criadoEm">,
  ) => Orcamento;
  updateOrcamento: (id: string, patch: Partial<Orcamento>) => void;
  duplicateOrcamento: (id: string) => Orcamento | null;
  deleteOrcamento: (id: string) => void;

  // Impressoras
  addImpressora: (imp: Omit<Impressora, "id">) => Impressora;
  updateImpressora: (id: string, patch: Partial<Impressora>) => void;
  deleteImpressora: (id: string) => void;

  // Configurações
  setDefaultParams: (p: PricingParams) => void;
  updateCanal: (id: string, patch: Partial<CanalPreset>) => void;
  addCanal: (c: Omit<CanalPreset, "id">) => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [marcaFilter, setMarcaFilter] = useState<MarcaFilter>("todas");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<AppState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          defaultParams: {
            ...DEFAULT_PRICING_PARAMS,
            ...(parsed.defaultParams ?? {}),
          },
        }));
      } else {
        // Migração suave da v1 se existir
        const rawV1 = localStorage.getItem("gestao3d:app_state:v1");
        if (rawV1) {
          const old = JSON.parse(rawV1) as {
            clientes?: Cliente[];
            rolos?: Array<{
              id: string;
              material: string;
              cor: string;
              marca: string;
              pesoNominalG: number;
              precoCentavos: number;
              situacao: string;
              dataCompra: string;
            }>;
            insumos?: Insumo[];
            orcamentos?: Orcamento[];
            canais?: CanalPreset[];
            nextOrcNumero?: number;
          };
          setState((prev) => ({
            ...prev,
            clientes: old.clientes ?? prev.clientes,
            insumos: old.insumos ?? prev.insumos,
            orcamentos: old.orcamentos ?? prev.orcamentos,
            canais: old.canais ?? prev.canais,
            nextOrcNumero: old.nextOrcNumero ?? prev.nextOrcNumero,
            rolos: (old.rolos ?? prev.rolos).map((r) => ({
              id: r.id,
              material: r.material,
              cor: r.cor,
              marca: r.marca,
              pesoNominalG: r.pesoNominalG,
              precoCentavos: r.precoCentavos,
              situacao:
                r.situacao === "em_uso"
                  ? "aberto"
                  : r.situacao === "fechado"
                    ? "lacrado"
                    : r.situacao === "acabado"
                      ? "acabado"
                      : "aberto",
              dataCompra: r.dataCompra,
            })),
          }));
        }
      }
      const savedTheme = localStorage.getItem("gestao3d:theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
    } catch {
      // usa estado inicial
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    if (hydrated) {
      try {
        localStorage.setItem("gestao3d:theme", theme);
      } catch {
        // ignora
      }
    }
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignora
    }
  }, [state, hydrated]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  const addCliente = useCallback((c: Omit<Cliente, "id" | "criadoEm">) => {
    const novo: Cliente = {
      ...c,
      id: uid("cli"),
      criadoEm: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, clientes: [novo, ...prev.clientes] }));
    return novo;
  }, []);

  const updateCliente = useCallback((id: string, patch: Partial<Cliente>) => {
    setState((prev) => ({
      ...prev,
      clientes: prev.clientes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCliente = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      clientes: prev.clientes.filter((c) => c.id !== id),
    }));
  }, []);

  const addRolo = useCallback((r: Omit<Rolo, "id">) => {
    const agora = new Date().toISOString();
    const novo: Rolo = {
      ...r,
      id: uid("rolo"),
      criadoEm: r.criadoEm ?? agora,
      abertoEm: r.situacao === "aberto" ? (r.abertoEm ?? agora) : r.abertoEm,
      encerradoEm:
        r.situacao === "acabado" ? (r.encerradoEm ?? agora) : r.encerradoEm,
      historico: r.historico ?? [
        { dataHora: agora, de: null, para: r.situacao },
      ],
    };
    setState((prev) => ({ ...prev, rolos: [novo, ...prev.rolos] }));
    return novo;
  }, []);

  const updateRolo = useCallback((id: string, patch: Partial<Rolo>) => {
    setState((prev) => ({
      ...prev,
      rolos: prev.rolos.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const moverRolo = useCallback((id: string, para: RoloSituacao) => {
    setState((prev) => ({
      ...prev,
      rolos: prev.rolos.map((r) => {
        if (r.id !== id || r.situacao === para) return r;
        const agora = new Date().toISOString();
        const historico = [
          { dataHora: agora, de: r.situacao, para },
          ...(r.historico ?? []),
        ];
        return {
          ...r,
          situacao: para,
          abertoEm: para === "aberto" ? agora : r.abertoEm,
          encerradoEm: para === "acabado" ? agora : r.encerradoEm,
          historico,
        };
      }),
    }));
  }, []);

  const deleteRolo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      rolos: prev.rolos.filter((r) => r.id !== id),
    }));
  }, []);

  const addInsumo = useCallback((i: Omit<Insumo, "id">) => {
    setState((prev) => ({
      ...prev,
      insumos: [{ ...i, id: uid("ins") }, ...prev.insumos],
    }));
  }, []);

  const ajustarInsumo = useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      insumos: prev.insumos.map((i) =>
        i.id === id
          ? { ...i, quantidade: Math.max(0, i.quantidade + delta) }
          : i,
      ),
    }));
  }, []);

  const deleteInsumo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      insumos: prev.insumos.filter((i) => i.id !== id),
    }));
  }, []);

  const addOrcamento = useCallback(
    (o: Omit<Orcamento, "id" | "numero" | "token" | "criadoEm">) => {
      let criado!: Orcamento;
      setState((prev) => {
        criado = {
          ...o,
          id: uid("orc"),
          numero: prev.nextOrcNumero,
          token: makeToken(),
          criadoEm: new Date().toISOString(),
        };
        return {
          ...prev,
          nextOrcNumero: prev.nextOrcNumero + 1,
          orcamentos: [criado, ...prev.orcamentos],
        };
      });
      return criado;
    },
    [],
  );

  const updateOrcamento = useCallback(
    (id: string, patch: Partial<Orcamento>) => {
      setState((prev) => ({
        ...prev,
        orcamentos: prev.orcamentos.map((o) =>
          o.id === id ? { ...o, ...patch } : o,
        ),
      }));
    },
    [],
  );

  const duplicateOrcamento = useCallback((id: string) => {
    let dup: Orcamento | null = null;
    setState((prev) => {
      const orig = prev.orcamentos.find((o) => o.id === id);
      if (!orig) return prev;
      dup = {
        ...orig,
        id: uid("orc"),
        numero: prev.nextOrcNumero,
        token: makeToken(),
        situacao: "rascunho",
        motivoRecusa: undefined,
        criadoEm: new Date().toISOString(),
        enviadoEm: undefined,
      };
      return {
        ...prev,
        nextOrcNumero: prev.nextOrcNumero + 1,
        orcamentos: [dup, ...prev.orcamentos],
      };
    });
    return dup;
  }, []);

  const deleteOrcamento = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      orcamentos: prev.orcamentos.filter((o) => o.id !== id),
    }));
  }, []);

  const addImpressora = useCallback((imp: Omit<Impressora, "id">) => {
    const nova: Impressora = { ...imp, id: uid("imp") };
    setState((prev) => ({ ...prev, impressoras: [...prev.impressoras, nova] }));
    return nova;
  }, []);

  const updateImpressora = useCallback(
    (id: string, patch: Partial<Impressora>) => {
      setState((prev) => ({
        ...prev,
        impressoras: prev.impressoras.map((i) =>
          i.id === id ? { ...i, ...patch } : i,
        ),
      }));
    },
    [],
  );

  const deleteImpressora = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      impressoras: prev.impressoras.filter((i) => i.id !== id),
    }));
  }, []);

  const setDefaultParams = useCallback((p: PricingParams) => {
    setState((prev) => ({ ...prev, defaultParams: p }));
  }, []);

  const updateCanal = useCallback(
    (id: string, patch: Partial<CanalPreset>) => {
      setState((prev) => ({
        ...prev,
        canais: prev.canais.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [],
  );

  const addCanal = useCallback((c: Omit<CanalPreset, "id">) => {
    setState((prev) => ({
      ...prev,
      canais: [...prev.canais, { ...c, id: uid("canal") }],
    }));
  }, []);

  return (
    <AppStoreContext.Provider
      value={{
        ...state,
        hydrated,
        marcaFilter,
        setMarcaFilter,
        theme,
        toggleTheme,
        addCliente,
        updateCliente,
        deleteCliente,
        addRolo,
        updateRolo,
        moverRolo,
        deleteRolo,
        addInsumo,
        ajustarInsumo,
        deleteInsumo,
        addOrcamento,
        updateOrcamento,
        duplicateOrcamento,
        deleteOrcamento,
        addImpressora,
        updateImpressora,
        deleteImpressora,
        setDefaultParams,
        updateCanal,
        addCanal,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore deve ser usado dentro de AppStoreProvider");
  }
  return ctx;
}
