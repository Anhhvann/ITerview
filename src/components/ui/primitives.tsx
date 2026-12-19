import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="6" fill="var(--accent)" />
      <path
        d="M9 10.5V17.5M14 7.5V20.5M19 11.5V16.5"
        stroke="var(--on-accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SurfaceCard({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "surface-card",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// Keep alias export so imports stay clean and consistent
export const GlassCard = SurfaceCard;

type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral:
    "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]",
  accent:
    "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]",
  success:
    "bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]",
  warning:
    "bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border)]",
  danger:
    "bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger-border)]",
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[12px] font-medium leading-tight",
        BADGE_STYLES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--on-accent)] border border-transparent hover:bg-[var(--accent-hover)]",
  secondary:
    "bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]",
  danger:
    "bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)] hover:bg-[#fee2e2]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "px-3 py-1.5 text-[12px] rounded-[4px]",
    md: "px-4 py-2 text-[14px] rounded-[6px]",
    lg: "px-5 py-2.5 text-[14px] rounded-[8px]",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        BUTTON_STYLES[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ProgressBar({
  value,
  tone = "accent",
  className,
}: {
  value: number;
  tone?: "accent" | "success" | "warning" | "danger";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const toneColor = {
    accent: "bg-[var(--accent)]",
    success: "bg-[var(--success)]",
    warning: "bg-[var(--warning)]",
    danger: "bg-[var(--danger)]",
  }[tone];

  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-150",
          toneColor
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function ScoreRing({
  score,
  size = 120,
  strokeWidth = 8,
  label = "/100",
  color,
  icon,
  showPercent = false,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
  icon?: React.ReactNode;
  showPercent?: boolean;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    color ??
    (clamped >= 75
      ? "var(--success)"
      : clamped >= 60
      ? "var(--accent)"
      : clamped >= 45
      ? "var(--warning)"
      : "var(--danger)");

  const fontSize = size <= 76 ? "text-[16px]" : size <= 96 ? "text-[20px]" : "text-[28px]";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {icon ? (
          icon
        ) : (
          <>
            <span className={cn(fontSize, "font-bold tracking-tight text-[var(--text)] tabular-nums")}>
              {clamped}{showPercent ? "%" : ""}
            </span>
            {label && (
              <span className="text-[11px] font-medium text-[var(--muted)] leading-none mt-0.5">
                {label}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
