"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Mic } from "lucide-react";
import { PLATFORM_NAV, SECONDARY_NAV, type NavItem } from "@/config/navigation";
import { useAppStore } from "@/core/store/app-store";
import { useI18n } from "@/core/i18n";
import { BrandMark } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { cn } from "@/lib/utils";
import type { CareerLevel, ITTrackId } from "@/types";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useI18n();

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex items-center gap-2.5 rounded-[var(--r-sm)] px-3 py-2 text-[14px] transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]",
          active
            ? "bg-[var(--surface-subtle)] font-medium text-[var(--text)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-[2px] bg-[var(--track)]"
          />
        )}
        <Icon
          strokeWidth={1.75}
          aria-hidden="true"
          className={cn("h-4 w-4", active ? "text-[var(--track-ink)]" : "text-[var(--muted)]")}
        />
        {t(item.labelKey)}
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3">
      <div className="space-y-0.5">{PLATFORM_NAV.map(renderItem)}</div>
      <div className="mt-3 space-y-0.5 border-t border-[var(--border)] pt-3">{SECONDARY_NAV.map(renderItem)}</div>
    </nav>
  );
}

function SidebarBrand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <BrandMark className="h-6 w-6" />
      <span className="text-[15px] font-semibold tracking-tight text-[var(--text)]">IntervAI</span>
    </Link>
  );
}

function ModelStatus() {
  const { aiConfig } = useAppStore();
  const { t } = useI18n();
  const custom = aiConfig.provider === "local" || Boolean(aiConfig.apiKey?.trim());
  return (
    <div className="border-t border-[var(--border)] p-3">
      <div className="flex items-center justify-between rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-[12px]">
        <span className="text-[var(--muted)]">{t("shell.model")}</span>
        <span className="font-mono font-medium text-[var(--text)]">{custom ? "Custom LLM" : "Qwen3.8-27B"}</span>
      </div>
    </div>
  );
}

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { profile, updateProfile } = useAppStore();
  const { t, lang, setLang } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Drive the active-track accent color (CSS: html[data-track]).
  useEffect(() => {
    document.documentElement.dataset.track = profile.targetTrack;
  }, [profile.targetTrack]);

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)] print:block">
      <a
        href="#main"
        className="sr-only z-50 rounded-[var(--r-sm)] bg-[var(--surface)] px-3 py-2 text-[14px] focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      >
        {t("shell.skipToContent")}
      </a>

      <aside className="fixed inset-y-0 z-30 hidden w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:flex print:hidden">
        <div className="flex h-14 items-center border-b border-[var(--border)] px-4">
          <SidebarBrand />
        </div>
        <NavLinks />
        <ModelStatus />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 print:hidden flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("shell.openMenu")}>
                  <Menu strokeWidth={1.75} className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 gap-0 p-0">
                <SheetHeader className="h-14 justify-center border-b border-[var(--border)] px-4 py-0">
                  <SheetTitle className="sr-only">{t("shell.menuTitle")}</SheetTitle>
                  <SheetDescription className="sr-only">{t("shell.menuTitle")}</SheetDescription>
                  <SidebarBrand />
                </SheetHeader>
                <NavLinks onNavigate={() => setMobileOpen(false)} />
                <ModelStatus />
              </SheetContent>
            </Sheet>

            <Select value={profile.targetTrack} onValueChange={(v) => updateProfile({ targetTrack: v as ITTrackId })}>
              <SelectTrigger size="sm" aria-label={t("shell.track")} className="w-[100px] sm:w-[150px] lg:w-[210px] border-[var(--border-strong)] bg-[var(--surface)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRACK_IDS.map((id) => {
                  const m = TRACK_META[id];
                  const Icon = m.icon;
                  return (
                    <SelectItem key={id} value={id}>
                      <Icon strokeWidth={1.75} className="h-4 w-4" style={{ color: m.solid }} aria-hidden="true" />
                      {m.label[lang]}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <Select value={profile.targetLevel} onValueChange={(v) => updateProfile({ targetLevel: v as CareerLevel })}>
              <SelectTrigger size="sm" aria-label={t("shell.level")} className="w-[96px] sm:w-[110px] border-[var(--border-strong)] bg-[var(--surface)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEVEL_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {LEVEL_META[id][lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              className="w-9 px-0 border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[12px]"
              aria-label={`${t("shell.language")}: ${lang === "vi" ? "English" : "Tiếng Việt"}`}
              onClick={() => setLang(lang === "vi" ? "en" : "vi")}
            >
              {lang.toUpperCase()}
            </Button>
            <ThemeToggle />
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/interview">
                <Mic strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                {t("shell.newInterview")}
              </Link>
            </Button>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
