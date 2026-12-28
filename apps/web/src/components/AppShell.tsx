"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Cpu,
  FileText,
  Moon,
  Package,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import { useAppStore, type MarcaFilter } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Calculadora", icon: Calculator },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/estoque", label: "Estoque", icon: Package },
  { href: "/impressoras", label: "Impressoras", icon: Cpu },
  { href: "/configuracoes", label: "Config.", icon: Settings },
] as const;

const MARCA_OPTIONS: { id: MarcaFilter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "creajoy", label: "Creajoy" },
  { id: "pilab", label: "Pi Lab" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { marcaFilter, setMarcaFilter, theme, toggleTheme } = useAppStore();

  // Links públicos de orçamento (/o/[token]) não mostram menu interno
  if (pathname?.startsWith("/o/")) {
    return <>{children}</>;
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
          <p className="text-[10px] text-center" style={{ color: "var(--text-muted)" }}>
            Dados salvos localmente (modo dev)
          </p>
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

      {/* Bottom Nav Mobile */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t lg:hidden"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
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
      </nav>
    </div>
  );
}
