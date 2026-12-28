import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { processAssistantMessage, type AppStateSnapshot } from "@/lib/assistant";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: { text?: string; state?: AppStateSnapshot };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  if (!text) {
    return NextResponse.json({ ok: false, error: "empty_message" }, { status: 400 });
  }

  const result = await processAssistantMessage({
    text,
    origem: "app",
    stateOverride: body.state,
  });

  return NextResponse.json({ ok: true, ...result });
}
