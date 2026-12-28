"use client";

import React, { useState, useEffect } from "react";
import { parseNumberBR } from "@gestao3d/core";
import { Check, Save } from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function ConfiguracoesPage() {
  const {
    canais,
    defaultParams,
    iaConfig,
    updateCanal,
    setDefaultParams,
    setIaConfig,
  } = useAppStore();

  const [salvo, setSalvo] = useState(false);

  const [tarifa, setTarifa] = useState(
    (defaultParams.tarifaKwhCentavos / 100).toFixed(2).replace(".", ","),
  );
  const [risco, setRisco] = useState(String(defaultParams.riscoFalhaBps / 100));
  const [embalagem, setEmbalagem] = useState(
    (defaultParams.embalagemInsumosCentavos / 100).toFixed(2).replace(".", ","),
  );
  const [imposto, setImposto] = useState(String(defaultParams.impostoBps / 100));
  const [lucroPct, setLucroPct] = useState(String(defaultParams.margemBps / 100));

  useEffect(() => {
    setTarifa((defaultParams.tarifaKwhCentavos / 100).toFixed(2).replace(".", ","));
    setRisco(String(defaultParams.riscoFalhaBps / 100));
    setEmbalagem((defaultParams.embalagemInsumosCentavos / 100).toFixed(2).replace(".", ","));
    setImposto(String(defaultParams.impostoBps / 100));
    setLucroPct(String(defaultParams.margemBps / 100));
  }, [defaultParams]);

  function handleSaveDefaults(e: React.FormEvent) {
    e.preventDefault();
    setDefaultParams({
      ...defaultParams,
      tarifaKwhCentavos: Math.max(0, Math.round(parseNumberBR(tarifa) * 100)),
      riscoFalhaBps: Math.min(
        10000,
        Math.max(0, Math.round(parseNumberBR(risco) * 100)),
      ),
      embalagemInsumosCentavos: Math.max(
        0,
        Math.round(parseNumberBR(embalagem) * 100),
      ),
      impostoBps: Math.min(
        10000,
        Math.max(0, Math.round(parseNumberBR(imposto) * 100)),
      ),
      margemBps: Math.min(
        100000,
        Math.max(0, Math.round(parseNumberBR(lucroPct) * 100)),
      ),
      modoLucro: "markup_custo",
    });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Configurações</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Valores globais da calculadora e taxas por canal. Potência e depreciação agora ficam na aba <strong>Impressoras</strong>.
        </p>
      </div>

      {/* Custos padrão */}
      <form onSubmit={handleSaveDefaults} className="card p-4 sm:p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Parâmetros padrão da calculadora
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Energia (R$/kWh)
            </label>
            <input
              className="input-field tabular-nums"
              value={tarifa}
              onChange={(e) => setTarifa(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Risco de falha (%)
            </label>
            <input
              className="input-field tabular-nums"
              value={risco}
              onChange={(e) => setRisco(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Embalagem padrão (R$)
            </label>
            <input
              className="input-field tabular-nums"
              value={embalagem}
              onChange={(e) => setEmbalagem(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Imposto padrão (%)
            </label>
            <input
              className="input-field tabular-nums"
              value={imposto}
              onChange={(e) => setImposto(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--success)" }}>
              Lucro desejado (%)
            </label>
            <input
              className="input-field tabular-nums font-semibold"
              value={lucroPct}
              onChange={(e) => setLucroPct(e.target.value)}
            />
          </div>
        </div>
        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          O <strong>Lucro desejado (%)</strong> é aplicado sobre o custo total: com <strong>100%</strong>, se o custo for R$ 20, você recebe R$ 20 livres de lucro líquido no bolso (já descontando taxas do canal e imposto). Com <strong>50%</strong>, recebe R$ 10 livres.
        </p>
        <button type="submit" className="btn-primary text-xs">
          {salvo ? (
            <>
              <Check className="h-4 w-4" /> Padrões salvos!
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Salvar padrões
            </>
          )}
        </button>
      </form>

      {/* Canais e taxas */}
      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Canais de venda e taxas (% + fixa)
        </h2>
        <div className="space-y-2.5">
          {canais.map((c) => (
            <div
              key={c.id}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center rounded-lg p-3"
              style={{ backgroundColor: "var(--surface-elevated)" }}
            >
              <div className="sm:col-span-6 text-sm font-medium">{c.nome}</div>
              <div className="sm:col-span-3">
                <label className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Taxa (%)
                </label>
                <input
                  className="input-field tabular-nums min-h-[38px]"
                  defaultValue={String(c.taxaBps / 100)}
                  onBlur={(e) =>
                    updateCanal(c.id, {
                      taxaBps: Math.max(0, Math.round(parseNumberBR(e.target.value) * 100)),
                    })
                  }
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Taxa fixa (R$)
                </label>
                <input
                  className="input-field tabular-nums min-h-[38px]"
                  defaultValue={(c.taxaFixaCentavos / 100).toFixed(2).replace(".", ",")}
                  onBlur={(e) =>
                    updateCanal(c.id, {
                      taxaFixaCentavos: Math.max(
                        0,
                        Math.round(parseNumberBR(e.target.value) * 100),
                      ),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* IA e Telegram */}
      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Assistente (IA &amp; Telegram)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Provedor de IA
            </label>
            <select
              className="input-field"
              value={iaConfig.provedor}
              onChange={(e) =>
                setIaConfig({
                  provedor: e.target.value as "openai" | "google" | "anthropic",
                })
              }
            >
              <option value="openai">OpenAI</option>
              <option value="google">Google (Gemini)</option>
              <option value="anthropic">Anthropic (Claude)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Modelo
            </label>
            <input
              className="input-field"
              defaultValue={iaConfig.modelo}
              onBlur={(e) => setIaConfig({ modelo: e.target.value.trim() })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Teto mensal IA (R$)
            </label>
            <input
              inputMode="decimal"
              className="input-field tabular-nums"
              defaultValue={(iaConfig.tetoMensalCentavos / 100)
                .toFixed(2)
                .replace(".", ",")}
              onBlur={(e) =>
                setIaConfig({
                  tetoMensalCentavos: Math.max(
                    0,
                    Math.round(parseNumberBR(e.target.value) * 100),
                  ),
                })
              }
            />
          </div>
        </div>
        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          As chaves de API e credenciais do Telegram podem ser cadastradas na aba <strong>Assistente</strong> (cifradas no banco) ou via variáveis de ambiente no EasyPanel.
        </p>
      </section>
    </div>
  );
}
