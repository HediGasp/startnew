"use client";

import React, { useState } from "react";
import {
  calcularValorHoraImpressora,
  formatBRL,
  parseNumberBR,
} from "@gestao3d/core";
import { Cpu, Plus, Trash2 } from "lucide-react";
import { useAppStore, type Impressora } from "@/lib/store";

export default function ImpressorasPage() {
  const { impressoras, addImpressora, updateImpressora, deleteImpressora } =
    useAppStore();

  const [nome, setNome] = useState("");
  const [modelo, setModelo] = useState("");
  const [potenciaMediaW, setPotenciaMediaW] = useState("200");
  const [potenciaPicoW, setPotenciaPicoW] = useState("700");
  const [valorPago, setValorPago] = useState("");
  const [valorResidual, setValorResidual] = useState("0");
  const [vidaUtilHoras, setVidaUtilHoras] = useState("3000");
  const [manutHora, setManutHora] = useState("0,20");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    addImpressora({
      nome: nome.trim(),
      modelo: modelo.trim() || "Impressora 3D",
      potenciaMediaW: Math.max(0, parseNumberBR(potenciaMediaW)),
      potenciaPicoW: Math.max(0, parseNumberBR(potenciaPicoW)),
      valorPagoCentavos: Math.max(0, Math.round(parseNumberBR(valorPago) * 100)),
      valorResidualCentavos: Math.max(
        0,
        Math.round(parseNumberBR(valorResidual) * 100),
      ),
      vidaUtilHoras: Math.max(1, Math.round(parseNumberBR(vidaUtilHoras) || 3000)),
      manutencaoPorHoraCentavos: Math.max(
        0,
        Math.round(parseNumberBR(manutHora) * 100),
      ),
      ativa: true,
    });
    setNome("");
    setModelo("");
    setValorPago("");
    setValorResidual("0");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Impressoras</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          A depreciação/hora e a potência média usadas na calculadora vêm automaticamente daqui.
        </p>
      </div>

      {/* Formulário de cadastro */}
      <form onSubmit={handleAdd} className="card p-4 sm:p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Cadastrar impressora
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Apelido / Nome
            </label>
            <input
              required
              className="input-field"
              placeholder="Ex.: SPARKX i7 #1"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Modelo
            </label>
            <input
              className="input-field"
              placeholder="Ex.: Creality SPARKX i7"
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Potência média (W)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              value={potenciaMediaW}
              onChange={(e) => setPotenciaMediaW(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Potência pico (W, ref.)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              value={potenciaPicoW}
              onChange={(e) => setPotenciaPicoW(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Valor pago (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              placeholder="Ex.: 3500,00"
              value={valorPago}
              onChange={(e) => setValorPago(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Valor residual (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              value={valorResidual}
              onChange={(e) => setValorResidual(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Vida útil (horas)
            </label>
            <input
              type="text"
              inputMode="numeric"
              className="input-field tabular-nums"
              value={vidaUtilHoras}
              onChange={(e) => setVidaUtilHoras(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--text-muted)" }}>
              Manutenção (R$/h)
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="input-field tabular-nums"
              value={manutHora}
              onChange={(e) => setManutHora(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Adicionar impressora
        </button>
      </form>

      {/* Nota da fórmula */}
      <div
        className="rounded-lg border p-3.5 text-xs leading-relaxed"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "var(--surface)",
          color: "var(--text-muted)",
        }}
      >
        <strong style={{ color: "var(--text)" }}>Como calculamos o custo/hora:</strong>{" "}
        <code>(Valor pago − Valor residual) ÷ Vida útil (h) + Manutenção/h</code>.
        Para impressoras FDM de mesa, a vida útil costuma ficar entre 2.500 h e 4.000 h.
        Já a <strong>potência média</strong> fica bem abaixo do pico (ex.: pico de 700 W no aquecimento da mesa, média real ~180–250 W durante a impressão).
      </div>

      {/* Lista */}
      {impressoras.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <Cpu className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhuma impressora cadastrada</p>
        </div>
      ) : (
        <div className="space-y-3">
          {impressoras.map((imp) => (
            <ImpressoraCard
              key={imp.id}
              imp={imp}
              onUpdate={(patch) => updateImpressora(imp.id, patch)}
              onDelete={() => deleteImpressora(imp.id)}
              canDelete={impressoras.length > 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ImpressoraCard({
  imp,
  onUpdate,
  onDelete,
  canDelete,
}: {
  imp: Impressora;
  onUpdate: (patch: Partial<Impressora>) => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const calc = calcularValorHoraImpressora({
    valorPagoCentavos: imp.valorPagoCentavos,
    valorResidualCentavos: imp.valorResidualCentavos,
    vidaUtilHoras: imp.vidaUtilHoras,
    manutencaoPorHoraCentavos: imp.manutencaoPorHoraCentavos,
  });

  return (
    <div className="card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">{imp.nome}</h3>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {imp.modelo} · Pico {imp.potenciaPicoW} W · Média {imp.potenciaMediaW} W
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right tabular-nums">
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Custo máquina/hora
            </p>
            <p className="text-lg font-bold" style={{ color: "var(--primary)" }}>
              {formatBRL(calc.totalPorHoraCentavos)}/h
            </p>
            <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              Depr. {formatBRL(calc.depreciacaoPorHoraCentavos)} + Manut.{" "}
              {formatBRL(calc.manutencaoPorHoraCentavos)}
            </p>
          </div>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="btn-secondary px-2.5 min-h-[38px]"
              style={{ color: "var(--error)" }}
              aria-label="Excluir impressora"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
            Potência média (W)
          </label>
          <input
            type="text"
            inputMode="decimal"
            className="input-field tabular-nums min-h-[38px]"
            defaultValue={String(imp.potenciaMediaW)}
            onBlur={(e) =>
              onUpdate({ potenciaMediaW: Math.max(0, parseNumberBR(e.target.value)) })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
            Valor pago (R$)
          </label>
          <input
            type="text"
            inputMode="decimal"
            className="input-field tabular-nums min-h-[38px]"
            defaultValue={(imp.valorPagoCentavos / 100).toFixed(2).replace(".", ",")}
            onBlur={(e) =>
              onUpdate({
                valorPagoCentavos: Math.max(0, Math.round(parseNumberBR(e.target.value) * 100)),
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
            Residual (R$)
          </label>
          <input
            type="text"
            inputMode="decimal"
            className="input-field tabular-nums min-h-[38px]"
            defaultValue={(imp.valorResidualCentavos / 100).toFixed(2).replace(".", ",")}
            onBlur={(e) =>
              onUpdate({
                valorResidualCentavos: Math.max(
                  0,
                  Math.round(parseNumberBR(e.target.value) * 100),
                ),
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
            Vida útil (h)
          </label>
          <input
            type="text"
            inputMode="numeric"
            className="input-field tabular-nums min-h-[38px]"
            defaultValue={String(imp.vidaUtilHoras)}
            onBlur={(e) =>
              onUpdate({
                vidaUtilHoras: Math.max(1, Math.round(parseNumberBR(e.target.value) || 3000)),
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
            Manut. (R$/h)
          </label>
          <input
            type="text"
            inputMode="decimal"
            className="input-field tabular-nums min-h-[38px]"
            defaultValue={(imp.manutencaoPorHoraCentavos / 100)
              .toFixed(2)
              .replace(".", ",")}
            onBlur={(e) =>
              onUpdate({
                manutencaoPorHoraCentavos: Math.max(
                  0,
                  Math.round(parseNumberBR(e.target.value) * 100),
                ),
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
