import { NextResponse } from "next/server";
import { getSql } from "@gestao3d/db";
import { ensureCoreTablesAndSeedUsers } from "@/lib/auth";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      ok: true,
      db: "not_configured",
    });
  }

  try {
    const sql = getSql();
    await sql`SELECT 1`;
    await ensureCoreTablesAndSeedUsers();
    const [{ total }] = await sql<{ total: string }[]>`
      SELECT count(*)::text AS total
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    return NextResponse.json({
      ok: true,
      db: "connected",
      tables: Number(total ?? 0),
    });
  } catch (err) {
    console.error("[health] erro ao conectar/inicializar o banco:", err);
    return NextResponse.json(
      { ok: false, db: "error" },
      { status: 503 },
    );
  }
}
