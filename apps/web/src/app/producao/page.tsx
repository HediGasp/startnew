"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { useAppStore, type ImpressaoSituacao } from "@/lib/store";

const LABELS: Record<ImpressaoSituacao, { label: string; cor: string }> = {
  planejada: { label: "Planejada", cor: "#9aa6be" },
  imprimindo: { label: "Imprimindo", cor: "#00aeef" },
  concluida: { label: "Concluída", cor: "#80c342" },
  falhou: { label: "Falhou", cor: "#ff7b72" },
};

export default function ProducaoPage() {
  const {
    impressoes,
    impressoras,
    addImpressao,
    updateImpressao,
    deleteImpressao,
  } = useAppStore();

  const [descricao, setDescricao] = useState("");
  const [impressoraId, setImpressoraId] = useState(impressoras[0]?.id ?? "");
  const [falhaId, setFalhaId] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!descricao.trim()) return;
    addImpressao({
      pedidoId: null,
      impressoraId: impressoraId || impressoras[0]?.id || "",
      descricao: descricao.trim(),
      situacao: "planejada",
    });
    setDescricao("");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Fila de produção</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Inicie, conclua ou marque falha informando em que % da impressão parou.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card p-4 sm:p-5 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[220px]">
          <input
            required
            className="input-field"
            placeholder="Descrição da mesa/peça. Ex.: 6 chaveiros preto"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </div>
        <select
          className="input-field w-auto min-w-[180px]"
          value={impressoraId || impressoras[0]?.id || ""}
          onChange={(e) => setImpressoraId(e.target.value)}
        >
          {impressoras.map((imp) => (
            <option key={imp.id} value={imp.id}>
              {imp.nome}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Adicionar à fila
        </button>
      </form>

      {impressoes.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <Printer className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Fila livre no momento</p>
        </div>
      ) : (
        <div className="space-y-3">
          {impressoes.map((job) => {
            const sit = LABELS[job.situacao];
            const impNome =
              impressoras.find((i) => i.id === job.impressoraId)?.nome ??
              "Impressora";
            return (
              <div key={job.id} className="card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{job.descricao}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${sit.cor} 18%, transparent)`,
                          color: sit.cor,
                        }}
                      >
                        {sit.label}
                        {job.situacao === "falhou" && job.progressoFalhaPct
                          ? ` (${job.progressoFalhaPct}%)`
                          : ""}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {impNome}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {job.situacao === "planejada" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateImpressao(job.id, {
                            situacao: "imprimindo",
                            inicioEm: new Date().toISOString(),
                          })
                        }
                        className="btn-primary text-xs min-h-[36px]"
                      >
                        <Play className="h-3.5 w-3.5" /> Iniciar
                      </button>
                    )}
                    {(job.situacao === "planejada" ||
                      job.situacao === "imprimindo") && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateImpressao(job.id, {
                              situacao: "concluida",
                              fimEm: new Date().toISOString(),
                            })
                          }
                          className="btn-secondary text-xs min-h-[36px]"
                          style={{ color: "var(--success)" }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Concluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setFalhaId(job.id)}
                          className="btn-secondary text-xs min-h-[36px]"
                          style={{ color: "var(--error)" }}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Falhou
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteImpressao(job.id)}
                      className="btn-secondary px-2.5 min-h-[36px]"
                      style={{ color: "var(--error)" }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {falhaId === job.id && (
                  <div
                    className="rounded-lg border p-3 flex flex-wrap items-center gap-2"
                    style={{
                      borderColor: "var(--error)",
                      backgroundColor: "color-mix(in srgb, var(--error) 8%, transparent)",
                    }}
                  >
                    <span className="text-xs font-medium">Quanto avançou antes de falhar?</span>
                    {[25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          updateImpressao(job.id, {
                            situacao: "falhou",
                            progressoFalhaPct: pct,
                            fimEm: new Date().toISOString(),
                          });
                          setFalhaId(null);
                        }}
                        className="btn-secondary text-xs min-h-[34px]"
                      >
                        {pct}%
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFalhaId(null)}
                      className="text-xs underline ml-2 cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
