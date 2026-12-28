import { NextResponse } from "next/server";
import { getSql } from "@gestao3d/db";
import {
  createSessionToken,
  ensureCoreTablesAndSeedUsers,
  getSessionCookieConfig,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL não configurada no servidor." },
      { status: 503 },
    );
  }

  let body: { email?: string; senha?: string; lembrar?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Requisição inválida." },
      { status: 400 },
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const senha = body.senha ?? "";
  const lembrar = body.lembrar !== false;
  if (!email || !senha) {
    return NextResponse.json(
      { ok: false, error: "Informe email e senha." },
      { status: 400 },
    );
  }

  try {
    await ensureCoreTablesAndSeedUsers();
    const sql = getSql();
    const rows = await sql<
      { id: string; nome: string; email: string; senha_hash: string }[]
    >`SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ${email} AND arquivado_em IS NULL LIMIT 1`;

    const user = rows[0];
    if (!user || !verifyPassword(senha, user.senha_hash)) {
      return NextResponse.json(
        { ok: false, error: "Email ou senha incorretos." },
        { status: 401 },
      );
    }

    const token = createSessionToken(user, lembrar);
    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, nome: user.nome, email: user.email },
    });
    res.cookies.set(getSessionCookieConfig(token, lembrar));
    return res;
  } catch (err) {
    console.error("[auth/login] erro:", err);
    return NextResponse.json(
      { ok: false, error: "Erro ao autenticar no servidor." },
      { status: 500 },
    );
  }
}
