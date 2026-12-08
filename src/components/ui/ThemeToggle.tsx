"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/core/i18n";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  const { t } = useI18n();

  useEffect(() => {
    const saved = localStorage.getItem("intervai_theme");
    const isDark = saved !== "light";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("intervai_theme", next ? "dark" : "light");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t("common.theme.light") : t("common.theme.dark")}
      title={dark ? t("common.theme.light") : t("common.theme.dark")}
      className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer"
    >
      {dark ? (
        <Sun strokeWidth={1.75} className="h-4 w-4" />
      ) : (
        <Moon strokeWidth={1.75} className="h-4 w-4" />
      )}
    </button>
  );
}
