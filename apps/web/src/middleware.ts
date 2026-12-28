import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "gestao3d_session";

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function isValidSessionCookie(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = process.env.BETTER_AUTH_SECRET || process.env.SESSION_SECRET || "";
  if (!secret || secret.length < 16) return false;

  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const mac = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(b64),
    );
    const expected = bytesToBase64Url(new Uint8Array(mac));
    if (expected !== sig) return false;

    const payloadJson = new TextDecoder().decode(base64UrlToBytes(b64));
    const payload = JSON.parse(payloadJson) as { exp?: number };
    return Boolean(payload.exp && payload.exp > Math.floor(Date.now() / 1000));
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rotas públicas liberadas sem login:
  // - `/` (Calculadora)
  // - `/login`
  // - `/o/[token]` (link público de orçamento para o cliente)
  // - APIs e assets estáticos
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/o/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const valid = await isValidSessionCookie(token);

  if (!valid) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
