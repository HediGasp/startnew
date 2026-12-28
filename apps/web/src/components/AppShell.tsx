"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Box,
  Calculator,
  ClipboardList,
  Cpu,
  FileText,
  Kanban,
  LayoutDashboard,
  MoreHorizontal,
  Moon,
  Package,
  Printer,
  Settings,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import { useAppStore, type MarcaFilter } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/", label: "Calculadora", icon: Calculator },
  { href: "/funil", label: "Funil", icon: Kanban },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText },
  { href: "/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/producao", label: "Produção", icon: Printer },
  { href: "/catalogo", label: "Catálogo", icon: Box },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/estoque", label: "Estoque", icon: Package },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/impressoras", label: "Impressoras", icon: Cpu },
  { href: "/assistente", label: "Assistente", icon: Bot },
  { href: "/configuracoes", label: "Config.", icon: Settings },
] as const;

const MOBILE_PRIMARY = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/", label: "Orçar", icon: Calculator },
  { href: "/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/producao", label: "Produção", icon: Printer },
] as const;

const MOBILE_MORE = [
  { href: "/funil", label: "Funil", icon: Kanban },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText },
  { href: "/catalogo", label: "Catálogo", icon: Box },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/estoque", label: "Estoque", icon: Package },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/impressoras", label: "Impressoras", icon: Cpu },
  { href: "/assistente", label: "Assistente", icon: Bot },
  { href: "/configuracoes", label: "Config.", icon: Settings },
] as const;

const MARCA_OPTIONS: { id: MarcaFilter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "creajoy", label: "Creajoy" },
  { id: "pilab", label: "Pi Lab" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    marcaFilter,
    setMarcaFilter,
    theme,
    toggleTheme,
    authUser,
    syncStatus,
    logout,
  } = useAppStore();
  const [moreOpen, setMoreOpen] = useState(false);

  // Links públicos de orçamento (/o/[token]) e tela de login não mostram menu interno
  if (pathname?.startsWith("/o/") || pathname === "/login") {
    return <>{children}</>;
  }

  // Visitante não autenticado na Calculadora (/): mostra apenas a Calculadora + botão Entrar
  if (pathname === "/" && !authUser) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)" }}>
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-6 backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface) 88%, transparent)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg font-bold text-xs"
              style={{ backgroundColor: "var(--primary)", color: "#0B111E" }}
            >
              3D
            </div>
            <span className="text-sm font-bold">Gestão 3D</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-secondary min-h-[36px] px-2.5"
              aria-label="Alternar tema"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link href="/login" className="btn-primary text-xs min-h-[36px]">
              Entrar
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ backgroundColor: "var(--bg)" }}>
      {/* Sidebar Desktop */}
      <aside
        className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg font-bold text-sm"
            style={{ backgroundColor: "var(--primary)", color: "#0B111E" }}
          >
            3D
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">Gestão 3D</p>
            <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
              Creajoy &amp; Pi Lab
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? "color-mix(in srgb, var(--primary) 16%, transparent)"
                    : "transparent",
                  color: active ? "var(--primary)" : "var(--text-muted)",
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t space-y-2" style={{ borderColor: "var(--border)" }}>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary w-full text-xs"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4" /> Tema claro
              </>
            ) : (
              <>
                <Moon className="h-4 w-4" /> Tema escuro
              </>
            )}
          </button>
          {authUser ? (
            <div className="space-y-1.5 text-center">
              <p className="text-[11px] font-semibold truncate">
                {authUser.nome}
              </p>
              <p
                className="text-[10px]"
                style={{
                  color:
                    syncStatus === "synced"
                      ? "var(--success)"
                      : syncStatus === "error"
                        ? "var(--error)"
                        : "var(--text-muted)",
                }}
              >
                {syncStatus === "synced"
                  ? "● Sincronizado na nuvem"
                  : syncStatus === "syncing"
                    ? "● Sincronizando..."
                    : syncStatus === "error"
                      ? "● Erro ao sincronizar"
                      : "● Modo local"}
              </p>
              <button
                type="button"
                onClick={() => logout()}
                className="text-[10px] underline cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                Sair
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="block text-[10px] text-center underline-offset-4 hover:underline"
              style={{ color: "var(--text-muted)" }}
            >
              Modo local · Entrar para sincronizar
            </Link>
          )}
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex-1 flex flex-col lg:pl-60 pb-20 lg:pb-0">
        {/* Topo global compacto */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-6 backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface) 88%, transparent)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-2 lg:hidden">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg font-bold text-xs"
              style={{ backgroundColor: "var(--primary)", color: "#0B111E" }}
            >
              3D
            </div>
            <span className="text-sm font-bold">Gestão 3D</span>
          </div>

          <div className="hidden lg:block text-xs" style={{ color: "var(--text-muted)" }}>
            Operação unificada · MEI
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex rounded-lg border p-0.5"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg)",
              }}
            >
              {MARCA_OPTIONS.map((opt) => {
                const active = marcaFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMarcaFilter(opt.id)}
                    className="min-h-[32px] rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--primary)" : "transparent",
                      color: active ? "#0B111E" : "var(--text-muted)",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="lg:hidden btn-secondary min-h-[36px] px-2.5"
              aria-label="Alternar tema"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>

      {/* Menu "Mais" no Mobile */}
      {moreOpen && (
        <div
          className="fixed inset-x-0 bottom-[56px] z-30 border-t p-3 grid grid-cols-3 gap-2 lg:hidden"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          {MOBILE_MORE.map((item) => {
            const Icon = item.icon;
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className="flex flex-col items-center justify-center gap-1 rounded-lg border p-2.5 text-[11px] font-medium"
                style={{
                  borderColor: active ? "var(--primary)" : "var(--border)",
                  backgroundColor: "var(--surface-elevated)",
                  color: active ? "var(--primary)" : "var(--text)",
                }}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Bottom Nav Mobile */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t lg:hidden"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        {MOBILE_PRIMARY.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] flex-1 text-[10px] font-medium"
              style={{
                color: active ? "var(--primary)" : "var(--text-muted)",
              }}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] flex-1 text-[10px] font-medium cursor-pointer"
          style={{
            color: moreOpen ? "var(--primary)" : "var(--text-muted)",
          }}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
}
