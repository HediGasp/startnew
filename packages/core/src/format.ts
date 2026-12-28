const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(centavos: number): string {
  return brlFormatter.format(centavos / 100);
}

export function formatGramas(mg: number): string {
  const g = mg / 1000;
  return `${g.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} g`;
}

export function formatDuracao(segundos: number): string {
  const totalMin = Math.round(segundos / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, "0")}`;
}

export function formatPercentualBps(bps: number): string {
  const pct = bps / 100;
  return `${pct.toLocaleString("pt-BR", {
    minimumFractionDigits: pct % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  })}%`;
}

export function parseBRLToCentavos(valor: string): number {
  const limpo = valor.replace(/[^\d.,-]/g, "").trim();
  if (!limpo) return 0;
  // Trata formato BR (1.234,56) e EN (1234.56)
  const normalizado =
    limpo.includes(",") && limpo.includes(".")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo.replace(",", ".");
  const num = Number.parseFloat(normalizado);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function parseNumberBR(valor: string): number {
  const limpo = valor.replace(/[^\d.,-]/g, "").trim();
  if (!limpo) return 0;
  const normalizado =
    limpo.includes(",") && limpo.includes(".")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo.replace(",", ".");
  const num = Number.parseFloat(normalizado);
  return Number.isFinite(num) ? num : 0;
}
