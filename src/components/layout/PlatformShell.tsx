"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Code2,
  FileSearch,
  Flame,
  LayoutDashboard,
  Map,
  Menu,
  Mic,
  Settings,
  X,
} from "lucide-react";
import { PLATFORM_NAV } from "@/config/navigation";
import { IT_TRACKS } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { BrandMark, cn } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const ICON_MAP = {
  LayoutDashboard,
  Mic,
  FileSearch,
  Map,
  Code2,
  Bot,
  Settings,
};

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, aiConfig } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const trackMeta = IT_TRACKS[profile.targetTrack];
  const hasRealKey =
    aiConfig.provider === "local" || Boolean(aiConfig.apiKey?.trim());

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-0.5 px-3 py-3">
      {PLATFORM_NAV.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between rounded-[6px] px-3 py-2 text-[14px] transition-colors duration-150",
              active
                ? "bg-[var(--surface-subtle)] text-[var(--text)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] font-normal"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                strokeWidth={1.75}
                className={cn(
                  "h-4 w-4",
                  active ? "text-[var(--accent)]" : "text-[var(--muted)]"
                )}
              />
              {item.label}
            </span>
            {item.badge && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)] font-mono">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)] z-30">
        <div className="flex h-14 items-center gap-2.5 px-4 border-b border-[var(--border)]">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="text-[15px] font-semibold tracking-tight text-[var(--text)]">
              IntervAI
            </span>
          </Link>
        </div>

        {renderNavLinks()}

        {/* Bottom Status */}
        <div className="p-3 border-t border-[var(--border)]">
          <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[var(--muted)]">Model</span>
              <span className="font-mono font-medium text-[var(--accent)]">
                {hasRealKey ? "Custom LLM" : "Qwen3.8-27B"}
              </span>
            </div>
            <p className="text-[12px] text-[var(--muted)] truncate">
              {trackMeta.shortName} · {profile.targetLevel}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[85vw] bg-[var(--surface)] border-r border-[var(--border)] flex flex-col z-10">
            <div className="flex h-14 items-center justify-between px-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <BrandMark className="h-5 w-5" />
                <span className="text-[15px] font-semibold text-[var(--text)]">
                  IntervAI
                </span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
                aria-label="Đóng menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-[4px] p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-[13px] text-[var(--muted)]">
              <span className="font-medium text-[var(--text)]">
                {profile.name}
              </span>
              <span>/</span>
              <span>
                {trackMeta.shortName} · {profile.targetLevel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-3 text-[12px] font-mono text-[var(--text-secondary)]">
              <span className="flex items-center gap-1">
                <Flame strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--warning)]" />
                {profile.streakDays}d
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <span>{profile.xp} XP</span>
            </div>

            <ThemeToggle />

            <Link
              href="/interview"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] transition-colors duration-150"
            >
              <Mic strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>Phỏng vấn mới</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
