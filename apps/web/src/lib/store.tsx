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

export type OportunidadeEtapa =
  | "novo"
  | "em_conversa"
  | "orcado"
  | "ganho"
  | "perdido";

export interface Oportunidade {
  id: string;
  marcaId: MarcaId;
  clienteNome: string;
  titulo: string;
  canalId: string;
  etapa: OportunidadeEtapa;
  valorEstimadoCentavos: number;
  proximoRetorno: string;
  motivoPerda?: MotivoRecusa;
  criadoEm: string;
}

export type PedidoSituacao =
  | "aguardando_sinal"
  | "na_fila"
  | "imprimindo"
  | "acabamento"
  | "pronto"
  | "entregue"
  | "cancelado";

export interface Pedido {
  id: string;
  numero: number;
  orcamentoId: string | null;
  marcaId: MarcaId;
  clienteNome: string;
  produtoNome: string;
  unidades: number;
  situacao: PedidoSituacao;
  prazo: string;
  custoOrcadoCentavos: number;
  totalCentavos: number;
  sinalCentavos: number;
  sinalPagoEm?: string;
  saldoPagoEm?: string;
  criadoEm: string;
}

export type ImpressaoSituacao =
  | "planejada"
  | "imprimindo"
  | "concluida"
  | "falhou";

export interface Impressao {
  id: string;
  pedidoId: string | null;
  impressoraId: string;
  descricao: string;
  situacao: ImpressaoSituacao;
  progressoFalhaPct?: number;
  inicioEm?: string;
  fimEm?: string;
  criadoEm: string;
}

export interface ProdutoCatalogo {
  id: string;
  marcaId: MarcaId;
  nome: string;
  descricao: string;
  pesoG: number;
  tempoMin: number;
  precoSugeridoCentavos: number;
  ativo: boolean;
}

export interface CategoriaFinanceira {
  id: string;
  nome: string;
  tipo: "receita" | "despesa";
}

export interface Lancamento {
  id: string;
  tipo: "receita" | "despesa";
  marcaId: MarcaId | null; // despesa comum pode ficar sem marca
  categoriaId: string;
  descricao: string;
  valorCentavos: number;
  competencia: string; // YYYY-MM
  vencimento: string; // YYYY-MM-DD
  pagoEm: string | null; // ISO ou null se pendente
  formaPagamento: string;
  pedidoId: string | null;
  criadoEm: string;
}

export const DEFAULT_CATEGORIAS: CategoriaFinanceira[] = [
  { id: "cat-vendas", nome: "Vendas", tipo: "receita" },
  { id: "cat-filamento", nome: "Filamento", tipo: "despesa" },
  { id: "cat-insumos", nome: "Insumos", tipo: "despesa" },
  { id: "cat-energia", nome: "Energia", tipo: "despesa" },
  { id: "cat-taxas", nome: "Taxas de canal", tipo: "despesa" },
  { id: "cat-frete", nome: "Frete", tipo: "despesa" },
  { id: "cat-manutencao", nome: "Manutenção", tipo: "despesa" },
  { id: "cat-equipamentos", nome: "Equipamentos", tipo: "despesa" },
  { id: "cat-das", nome: "DAS", tipo: "despesa" },
  { id: "cat-marketing", nome: "Marketing", tipo: "despesa" },
  { id: "cat-outros", nome: "Outros", tipo: "despesa" },
];

export interface MetaIndicador {
  id: string;
  indicador: "lucro_mensal" | "taxa_fechamento" | "ticket_medio" | "limite_falhas";
  label: string;
  valorAlvo: number; // centavos para moeda, bps para %
  unidade: "brl" | "pct";
}

export interface IaConfig {
  provedor: "openai" | "google" | "anthropic";
  modelo: string;
  tetoMensalCentavos: number;
  gastoAtualCentavos: number;
  telegramGrupoId: string;
  telegramAtivo: boolean;
}

export interface IaAcaoLog {
  id: string;
  dataHora: string;
  origem: "telegram" | "app";
  comando: string;
  resumo: string;
  tokens: number;
  custoCentavos: number;
  desfeito: boolean;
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
  oportunidades: Oportunidade[];
  pedidos: Pedido[];
  impressoes: Impressao[];
  produtos: ProdutoCatalogo[];
  categorias: CategoriaFinanceira[];
  lancamentos: Lancamento[];
  meiLimiteAnualCentavos: number;
  metas: MetaIndicador[];
  iaConfig: IaConfig;
  iaLogs: IaAcaoLog[];
  canais: CanalPreset[];
  impressoras: Impressora[];
  defaultParams: PricingParams;
  nextOrcNumero: number;
  nextPedidoNumero: number;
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
  oportunidades: [],
  pedidos: [],
  impressoes: [],
  produtos: [],
  categorias: DEFAULT_CATEGORIAS,
  lancamentos: [],
  meiLimiteAnualCentavos: 8100000, // R$ 81.000,00 (editável — conferir com o contador)
  metas: [
    {
      id: "meta-lucro",
      indicador: "lucro_mensal",
      label: "Lucro líquido do mês",
      valorAlvo: 0,
      unidade: "brl",
    },
    {
      id: "meta-fechamento",
      indicador: "taxa_fechamento",
      label: "Taxa de fechamento",
      valorAlvo: 0,
      unidade: "pct",
    },
    {
      id: "meta-falhas",
      indicador: "limite_falhas",
      label: "Limite máximo de falhas",
      valorAlvo: 1000, // 10%
      unidade: "pct",
    },
  ],
  iaConfig: {
    provedor: "openai",
    modelo: "gpt-4o-mini",
    tetoMensalCentavos: 3000, // R$ 30,00/mês
    gastoAtualCentavos: 0,
    telegramGrupoId: "",
    telegramAtivo: false,
  },
  iaLogs: [],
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
  nextPedidoNumero: 2001,
};

export interface AuthUser {
  id: string;
  nome: string;
  email: string;
}

export type SyncStatus = "local" | "syncing" | "synced" | "error";

interface AppStoreContextValue extends AppState {
  hydrated: boolean;
  authUser: AuthUser | null;
  syncStatus: SyncStatus;
  logout: () => Promise<void>;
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
  converterOrcamentoEmPedido: (orcamentoId: string) => Pedido | null;

  // Funil (oportunidades)
  addOportunidade: (o: Omit<Oportunidade, "id" | "criadoEm">) => Oportunidade;
  updateOportunidade: (id: string, patch: Partial<Oportunidade>) => void;
  deleteOportunidade: (id: string) => void;

  // Pedidos
  addPedido: (p: Omit<Pedido, "id" | "numero" | "criadoEm">) => Pedido;
  updatePedido: (id: string, patch: Partial<Pedido>) => void;
  deletePedido: (id: string) => void;

  // Produção (impressões)
  addImpressao: (imp: Omit<Impressao, "id" | "criadoEm">) => Impressao;
  updateImpressao: (id: string, patch: Partial<Impressao>) => void;
  deleteImpressao: (id: string) => void;

  // Catálogo
  addProduto: (p: Omit<ProdutoCatalogo, "id">) => ProdutoCatalogo;
  updateProduto: (id: string, patch: Partial<ProdutoCatalogo>) => void;
  deleteProduto: (id: string) => void;

  // Financeiro & MEI
  addLancamento: (l: Omit<Lancamento, "id" | "criadoEm">) => Lancamento;
  updateLancamento: (id: string, patch: Partial<Lancamento>) => void;
  deleteLancamento: (id: string) => void;
  setMeiLimiteAnualCentavos: (valor: number) => void;

  // Metas & Assistente (Fases 5 e 6)
  updateMeta: (id: string, valorAlvo: number) => void;
  setIaConfig: (patch: Partial<IaConfig>) => void;
  addIaLog: (log: Omit<IaAcaoLog, "id" | "dataHora" | "desfeito">) => void;
  toggleDesfazerIaLog: (id: string) => void;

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
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [remoteLoaded, setRemoteLoaded] = useState(false);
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

  // Verifica sessão no servidor e carrega estado compartilhado do PostgreSQL
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    async function checkAndPull() {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (!meRes.ok) {
          if (!cancelled) {
            setAuthUser(null);
            setSyncStatus("local");
          }
          return;
        }
        const meJson = (await meRes.json()) as { user?: AuthUser };
        if (!meJson.user || cancelled) return;
        setAuthUser(meJson.user);
        setSyncStatus("syncing");

        const stRes = await fetch("/api/state", { cache: "no-store" });
        if (stRes.ok) {
          const stJson = (await stRes.json()) as {
            data?: Partial<AppState> | null;
          };
          if (!cancelled && stJson.data) {
            setState((prev) => ({
              ...prev,
              ...stJson.data,
              defaultParams: {
                ...DEFAULT_PRICING_PARAMS,
                ...(stJson.data?.defaultParams ?? {}),
              },
            }));
          }
        }
        if (!cancelled) {
          setRemoteLoaded(true);
          setSyncStatus("synced");
        }
      } catch {
        if (!cancelled) setSyncStatus("local");
      }
    }

    checkAndPull();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  // Envia alterações para o PostgreSQL (debounce 600ms) quando autenticado
  useEffect(() => {
    if (!hydrated || !authUser || !remoteLoaded) return;
    const timer = setTimeout(async () => {
      try {
        setSyncStatus("syncing");
        const res = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: state }),
        });
        setSyncStatus(res.ok ? "synced" : "error");
      } catch {
        setSyncStatus("error");
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [state, hydrated, authUser, remoteLoaded]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignora
    }
    setAuthUser(null);
    setRemoteLoaded(false);
    setSyncStatus("local");
  }, []);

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

  const converterOrcamentoEmPedido = useCallback((orcamentoId: string) => {
    let criado: Pedido | null = null;
    setState((prev) => {
      const orc = prev.orcamentos.find((o) => o.id === orcamentoId);
      if (!orc) return prev;
      criado = {
        id: uid("ped"),
        numero: prev.nextPedidoNumero,
        orcamentoId: orc.id,
        marcaId: orc.marcaId,
        clienteNome: orc.clienteNome || "Cliente",
        produtoNome: orc.produtoNome,
        unidades: orc.unidades,
        situacao: "aguardando_sinal",
        prazo: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
        custoOrcadoCentavos: orc.custoCentavos,
        totalCentavos: orc.precoCentavos,
        sinalCentavos: Math.round(orc.precoCentavos / 2),
        criadoEm: new Date().toISOString(),
      };
      return {
        ...prev,
        nextPedidoNumero: prev.nextPedidoNumero + 1,
        pedidos: [criado, ...prev.pedidos],
        orcamentos: prev.orcamentos.map((o) =>
          o.id === orc.id ? { ...o, situacao: "aprovado" } : o,
        ),
      };
    });
    return criado;
  }, []);

  const addOportunidade = useCallback(
    (o: Omit<Oportunidade, "id" | "criadoEm">) => {
      const nova: Oportunidade = {
        ...o,
        id: uid("op"),
        criadoEm: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        oportunidades: [nova, ...prev.oportunidades],
      }));
      return nova;
    },
    [],
  );

  const updateOportunidade = useCallback(
    (id: string, patch: Partial<Oportunidade>) => {
      setState((prev) => ({
        ...prev,
        oportunidades: prev.oportunidades.map((o) =>
          o.id === id ? { ...o, ...patch } : o,
        ),
      }));
    },
    [],
  );

  const deleteOportunidade = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      oportunidades: prev.oportunidades.filter((o) => o.id !== id),
    }));
  }, []);

  const addPedido = useCallback(
    (p: Omit<Pedido, "id" | "numero" | "criadoEm">) => {
      let criado!: Pedido;
      setState((prev) => {
        criado = {
          ...p,
          id: uid("ped"),
          numero: prev.nextPedidoNumero,
          criadoEm: new Date().toISOString(),
        };
        return {
          ...prev,
          nextPedidoNumero: prev.nextPedidoNumero + 1,
          pedidos: [criado, ...prev.pedidos],
        };
      });
      return criado;
    },
    [],
  );

  const updatePedido = useCallback((id: string, patch: Partial<Pedido>) => {
    setState((prev) => ({
      ...prev,
      pedidos: prev.pedidos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deletePedido = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      pedidos: prev.pedidos.filter((p) => p.id !== id),
    }));
  }, []);

  const addImpressao = useCallback(
    (imp: Omit<Impressao, "id" | "criadoEm">) => {
      const nova: Impressao = {
        ...imp,
        id: uid("job"),
        criadoEm: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        impressoes: [nova, ...prev.impressoes],
      }));
      return nova;
    },
    [],
  );

  const updateImpressao = useCallback(
    (id: string, patch: Partial<Impressao>) => {
      setState((prev) => ({
        ...prev,
        impressoes: prev.impressoes.map((j) =>
          j.id === id ? { ...j, ...patch } : j,
        ),
      }));
    },
    [],
  );

  const deleteImpressao = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      impressoes: prev.impressoes.filter((j) => j.id !== id),
    }));
  }, []);

  const addProduto = useCallback((p: Omit<ProdutoCatalogo, "id">) => {
    const novo: ProdutoCatalogo = { ...p, id: uid("prod") };
    setState((prev) => ({ ...prev, produtos: [novo, ...prev.produtos] }));
    return novo;
  }, []);

  const updateProduto = useCallback(
    (id: string, patch: Partial<ProdutoCatalogo>) => {
      setState((prev) => ({
        ...prev,
        produtos: prev.produtos.map((p) =>
          p.id === id ? { ...p, ...patch } : p,
        ),
      }));
    },
    [],
  );

  const deleteProduto = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      produtos: prev.produtos.filter((p) => p.id !== id),
    }));
  }, []);

  const addLancamento = useCallback(
    (l: Omit<Lancamento, "id" | "criadoEm">) => {
      const novo: Lancamento = {
        ...l,
        id: uid("lanc"),
        criadoEm: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        lancamentos: [novo, ...prev.lancamentos],
      }));
      return novo;
    },
    [],
  );

  const updateLancamento = useCallback(
    (id: string, patch: Partial<Lancamento>) => {
      setState((prev) => ({
        ...prev,
        lancamentos: prev.lancamentos.map((l) =>
          l.id === id ? { ...l, ...patch } : l,
        ),
      }));
    },
    [],
  );

  const deleteLancamento = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lancamentos: prev.lancamentos.filter((l) => l.id !== id),
    }));
  }, []);

  const setMeiLimiteAnualCentavos = useCallback((valor: number) => {
    setState((prev) => ({
      ...prev,
      meiLimiteAnualCentavos: Math.max(0, valor),
    }));
  }, []);

  const updateMeta = useCallback((id: string, valorAlvo: number) => {
    setState((prev) => ({
      ...prev,
      metas: prev.metas.map((m) =>
        m.id === id ? { ...m, valorAlvo: Math.max(0, valorAlvo) } : m,
      ),
    }));
  }, []);

  const setIaConfig = useCallback((patch: Partial<IaConfig>) => {
    setState((prev) => ({
      ...prev,
      iaConfig: { ...prev.iaConfig, ...patch },
    }));
  }, []);

  const addIaLog = useCallback(
    (log: Omit<IaAcaoLog, "id" | "dataHora" | "desfeito">) => {
      setState((prev) => ({
        ...prev,
        iaLogs: [
          {
            ...log,
            id: uid("ia"),
            dataHora: new Date().toISOString(),
            desfeito: false,
          },
          ...prev.iaLogs,
        ].slice(0, 100),
      }));
    },
    [],
  );

  const toggleDesfazerIaLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      iaLogs: prev.iaLogs.map((l) =>
        l.id === id ? { ...l, desfeito: !l.desfeito } : l,
      ),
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
        authUser,
        syncStatus,
        logout,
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
        converterOrcamentoEmPedido,
        addOportunidade,
        updateOportunidade,
        deleteOportunidade,
        addPedido,
        updatePedido,
        deletePedido,
        addImpressao,
        updateImpressao,
        deleteImpressao,
        addProduto,
        updateProduto,
        deleteProduto,
        addLancamento,
        updateLancamento,
        deleteLancamento,
        setMeiLimiteAnualCentavos,
        updateMeta,
        setIaConfig,
        addIaLog,
        toggleDesfazerIaLog,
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
