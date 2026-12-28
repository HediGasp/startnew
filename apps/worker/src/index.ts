/**
 * Worker de background — Gestão 3D Prints.
 *
 * Responsável nas próximas fases por:
 * - Consumir fila de tarefas no PostgreSQL (FOR UPDATE SKIP LOCKED)
 * - Bot do Telegram (/hoje, /fila, /caixa, /atrasados) e confirmações inline
 * - Alertas em SQL (orçamentos sem resposta há 2 dias, estoque baixo, etc.)
 * - Resumo diário e indexação RAG (pgvector)
 */

const INTERVAL_MS = Number(process.env.WORKER_POLL_MS ?? 15_000);

async function tick() {
  const agora = new Date().toISOString();
  console.log(`[worker] ativo em ${agora} — aguardando configuração de DATABASE_URL/TELEGRAM`);
}

async function main() {
  console.log("[worker] iniciando Gestão 3D worker...");
  await tick();
  setInterval(() => {
    tick().catch((err) => {
      console.error("[worker] erro no ciclo:", err);
    });
  }, INTERVAL_MS);
}

main().catch((err) => {
  console.error("[worker] falha fatal:", err);
  process.exit(1);
});
