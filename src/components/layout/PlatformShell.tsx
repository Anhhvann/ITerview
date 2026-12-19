"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Menu, Mic, User } from "lucide-react";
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
  const { t, lang } = useI18n();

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
          "relative flex items-center gap-3 rounded-[6px] px-3 py-[7px] text-[13.5px] transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]",
          active
            ? "bg-[var(--sidebar-surface)] font-medium text-[var(--sidebar-text)] before:absolute before:-left-3.5 before:top-1.5 before:bottom-1.5 before:w-[2px] before:rounded-r before:bg-[var(--accent)]"
            : "text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-surface)]/60 hover:text-[var(--sidebar-text)]"
        )}
      >
        <Icon
          strokeWidth={1.85}
          aria-hidden="true"
          className={cn("h-4 w-4 shrink-0", active ? "text-[var(--accent)]" : "text-[var(--sidebar-muted)]")}
        />
        <span className="truncate">{t(item.labelKey)}</span>
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-3.5 py-4">
      <p className="label-mono mb-2 px-3">
        {lang === "en" ? "Practice" : "Luyện tập"}
      </p>
      <div className="space-y-0.5">{PLATFORM_NAV.map(renderItem)}</div>

      <p className="label-mono mb-2 mt-7 px-3">
        {lang === "en" ? "Tools" : "Tiện ích"}
      </p>
      <div className="space-y-0.5">{SECONDARY_NAV.map(renderItem)}</div>
    </nav>
  );
}

function SidebarBrand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <BrandMark className="h-7 w-7" />
      <span className="font-display text-[19px] text-[var(--sidebar-text)]">IntervAI</span>
    </Link>
  );
}

function SidebarUserFooter({ onNavigate }: { onNavigate?: () => void }) {
  const { authUser, profile, logoutAccount } = useAppStore();
  const { lang } = useI18n();
  const vi = lang === "vi";
  const trackLabel = TRACK_META[profile.targetTrack]?.short[lang] ?? profile.targetTrack;
  const initials = (profile.name || "U")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="border-t border-[var(--sidebar-border)] p-3.5">
      {authUser ? (
        <div className="flex items-center justify-between gap-2 rounded-[8px] p-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--sidebar-border)] bg-[var(--sidebar-surface)] font-mono text-[11px] font-medium text-[var(--sidebar-text)]">
              {initials || <User className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[var(--sidebar-text)]">{profile.name}</p>
              <p className="truncate text-[11px] text-[var(--sidebar-muted)]">
                {trackLabel} · {LEVEL_META[profile.targetLevel][lang]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logoutAccount()}
            title={vi ? "Đăng xuất" : "Sign out"}
            aria-label={vi ? "Đăng xuất" : "Sign out"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--sidebar-muted)] transition-colors hover:bg-[var(--sidebar-surface)] hover:text-[var(--sidebar-text)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          onClick={onNavigate}
          className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--sidebar-border)] bg-[var(--sidebar-surface)] px-3 py-2.5 text-[13px] font-semibold text-[var(--sidebar-text)] transition-colors hover:border-[var(--accent)]"
        >
          <span className="flex items-center gap-2 truncate">
            <LogIn className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span className="truncate">{vi ? "Đăng nhập để giữ tiến độ" : "Sign in to keep progress"}</span>
          </span>
        </Link>
      )}
    </div>
  );
}

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { authUser, profile, updateProfile } = useAppStore();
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

      <aside className="fixed inset-y-0 z-30 hidden w-60 flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] lg:flex print:hidden">
        <div className="flex h-14 items-center px-5">
          <SidebarBrand />
        </div>
        <NavLinks />
        <SidebarUserFooter />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60 print:pl-0">
        <header className="sticky top-0 z-20 print:hidden flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("shell.openMenu")}>
                  <Menu strokeWidth={1.75} className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 gap-0 border-r-[var(--sidebar-border)] bg-[var(--sidebar-bg)] p-0 text-[var(--sidebar-text)]">
                <SheetHeader className="h-16 justify-center border-b border-[var(--sidebar-border)] px-5 py-0">
                  <SheetTitle className="sr-only">{t("shell.menuTitle")}</SheetTitle>
                  <SheetDescription className="sr-only">{t("shell.menuTitle")}</SheetDescription>
                  <SidebarBrand />
                </SheetHeader>
                <NavLinks onNavigate={() => setMobileOpen(false)} />
                <SidebarUserFooter onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>

            <Select value={profile.targetTrack} onValueChange={(v) => updateProfile({ targetTrack: v as ITTrackId })}>
              <SelectTrigger size="sm" aria-label={t("shell.track")} className="w-[120px] sm:w-[170px] lg:w-[236px] border-[var(--border-strong)] bg-[var(--surface)]">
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
            {!authUser && (
              <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">{lang === "vi" ? "Đăng nhập" : "Sign in"}</Link>
              </Button>
            )}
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
