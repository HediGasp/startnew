"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { formatBRL, parseNumberBR, type MarcaId } from "@gestao3d/core";
import { Box, Calculator, Plus, Trash2 } from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function CatalogoPage() {
  const { produtos, marcaFilter, addProduto, deleteProduto } = useAppStore();

  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [marcaId, setMarcaId] = useState<MarcaId>("creajoy");
  const [pesoG, setPesoG] = useState("");
  const [tempoMin, setTempoMin] = useState("");
  const [preco, setPreco] = useState("");

  const filtrados = useMemo(() => {
    if (marcaFilter === "todas") return produtos;
    return produtos.filter((p) => p.marcaId === marcaFilter);
  }, [produtos, marcaFilter]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    addProduto({
      marcaId,
      nome: nome.trim(),
      descricao: descricao.trim(),
      pesoG: Math.max(0, parseNumberBR(pesoG)),
      tempoMin: Math.max(0, Math.round(parseNumberBR(tempoMin))),
      precoSugeridoCentavos: Math.max(0, Math.round(parseNumberBR(preco) * 100)),
      ativo: true,
    });
    setNome("");
    setDescricao("");
    setPesoG("");
    setTempoMin("");
    setPreco("");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Catálogo de produtos</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Produtos prontos por marca com peso, tempo e preço de referência.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            required
            className="input-field lg:col-span-2"
            placeholder="Nome do produto"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <select
            className="input-field"
            value={marcaId}
            onChange={(e) => setMarcaId(e.target.value as MarcaId)}
          >
            <option value="creajoy">Creajoy Lab</option>
            <option value="pilab">Pi Lab</option>
          </select>
          <input
            inputMode="decimal"
            className="input-field tabular-nums"
            placeholder="Peso (g)"
            value={pesoG}
            onChange={(e) => setPesoG(e.target.value)}
          />
          <input
            inputMode="numeric"
            className="input-field tabular-nums"
            placeholder="Tempo (min)"
            value={tempoMin}
            onChange={(e) => setTempoMin(e.target.value)}
          />
          <input
            inputMode="decimal"
            className="input-field tabular-nums"
            placeholder="Preço sug. (R$)"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            className="input-field sm:col-span-9"
            placeholder="Descrição curta (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
          <button type="submit" className="btn-primary text-xs sm:col-span-3">
            <Plus className="h-4 w-4" /> Adicionar produto
          </button>
        </div>
      </form>

      {filtrados.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <Box className="h-8 w-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm font-semibold">Nenhum produto no catálogo ainda</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((p) => (
            <div key={p.id} className="card p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{p.nome}</p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {p.marcaId === "creajoy" ? "Creajoy Lab" : "Pi Lab"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteProduto(p.id)}
                    style={{ color: "var(--error)" }}
                    className="cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {p.descricao && (
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {p.descricao}
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span style={{ color: "var(--text-muted)" }}>
                    {p.pesoG}g · {p.tempoMin} min
                  </span>
                  <strong className="text-sm" style={{ color: "var(--primary)" }}>
                    {formatBRL(p.precoSugeridoCentavos)}
                  </strong>
                </div>
                <Link href="/" className="btn-secondary w-full text-xs min-h-[36px]">
                  <Calculator className="h-3.5 w-3.5" /> Orçar na calculadora
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
