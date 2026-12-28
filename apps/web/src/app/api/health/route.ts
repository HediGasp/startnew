import { NextResponse } from "next/server";
import { getSql } from "@gestao3d/db";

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
    return NextResponse.json({ ok: true, db: "connected" });
  } catch (err) {
    console.error("[health] erro ao conectar no banco:", err);
    return NextResponse.json(
      { ok: false, db: "error" },
      { status: 503 },
    );
  }
}
