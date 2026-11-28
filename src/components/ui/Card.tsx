"use client";

import { forwardRef } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

type CardVariant = "default" | "hero" | "medical" | "emergency" | "warning";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: "none" | "sm" | "md" | "lg";
}

const variantClasses: Record<CardVariant, string> = {
  default: "border-ink-800/80 bg-ink-900/60",
  hero: "border-emergency-900/50 bg-gradient-to-br from-ink-900/90 to-ink-950/90 shadow-glow",
  medical: "border-medical-900/50 bg-medical-950/20",
  emergency: "border-emergency-900/50 bg-emergency-950/20",
  warning: "border-amber-900/50 bg-amber-950/20",
};

const paddingClasses: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-5",
  lg: "p-6",
};

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ variant = "default", padding = "md", className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={twMerge(
          clsx(
            "rounded-2xl border shadow-card backdrop-blur-sm",
            variantClasses[variant],
            paddingClasses[padding],
            className
          )
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

/* ============================================================
   CardSection — a lightweight header/body/footer layout helper
   ============================================================ */

export interface CardSectionProps {
  title?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function CardSection({
  title,
  icon,
  action,
  children,
  className,
}: CardSectionProps) {
  return (
    <section className={twMerge("space-y-3", className)}>
      {(title || icon || action) && (
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-ink-300">
            {icon}
            {title && (
              <h2 className="text-sm font-semibold text-ink-200">{title}</h2>
            )}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}