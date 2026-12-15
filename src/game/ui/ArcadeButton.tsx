import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "accent";
}

const VARIANTS = {
  primary:
    "border-primary bg-primary text-primary-foreground shadow-glow hover:bg-primary/85",
  ghost: "border-border bg-secondary/60 text-foreground hover:border-primary hover:text-primary",
  accent: "border-accent bg-accent text-accent-foreground shadow-glow-accent hover:bg-accent/85",
} as const;

export function ArcadeButton({ variant = "ghost", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        "font-display min-h-12 w-full rounded-md border-2 px-4 py-3 text-[11px] uppercase leading-relaxed tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}