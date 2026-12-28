import { NextResponse } from "next/server";
import { getLogoutCookieConfig } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getLogoutCookieConfig());
  return res;
}
