import { NextResponse } from "next/server";
import { getSql } from "@gestao3d/db";
import { ensureCoreTablesAndSeedUsers, getSessionUser } from "@/lib/auth";

const STATE_KEY = "app_state_v2";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    await ensureCoreTablesAndSeedUsers();
    const sql = getSql();
    const rows = await sql<{ valor_json: unknown; atualizado_em: string }[]>`
      SELECT valor_json, atualizado_em
      FROM configuracoes
      WHERE chave = ${STATE_KEY}
      LIMIT 1
    `;
    const row = rows[0];
    return NextResponse.json({
      ok: true,
      data: row?.valor_json ?? null,
      updatedAt: row?.atualizado_em ?? null,
    });
  } catch (err) {
    console.error("[api/state GET] erro:", err);
    return NextResponse.json({ ok: false, error: "db_error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: { data?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (!body || typeof body.data !== "object" || body.data === null) {
    return NextResponse.json({ ok: false, error: "invalid_data" }, { status: 400 });
  }

  try {
    await ensureCoreTablesAndSeedUsers();
    const sql = getSql();
    const jsonPayload = JSON.stringify(body.data);
    await sql`
      INSERT INTO configuracoes (chave, valor_json, criado_por, atualizado_em)
      VALUES (${STATE_KEY}, ${jsonPayload}::jsonb, ${user.userId}::uuid, now())
      ON CONFLICT (chave)
      DO UPDATE SET
        valor_json = EXCLUDED.valor_json,
        criado_por = EXCLUDED.criado_por,
        atualizado_em = now()
    `;
    await sql`
      INSERT INTO auditoria (usuario_id, origem, acao)
      VALUES (${user.userId}::uuid, 'web', 'sync_state')
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/state PUT] erro:", err);
    return NextResponse.json({ ok: false, error: "db_error" }, { status: 500 });
  }
}
