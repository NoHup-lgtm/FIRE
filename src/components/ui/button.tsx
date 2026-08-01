import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, CSSProperties, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gradient" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "gradient", size = "md", loading, children, disabled, style, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-150 focus-visible:outline-none disabled:opacity-40 disabled:cursor-not-allowed select-none";

    const sizes = {
      sm: "h-8 px-3 text-xs",
      md: "h-10 px-4 text-sm",
      lg: "h-11 px-6 text-sm",
    };

    const variantStyles: Record<string, CSSProperties> = {
      gradient: { background: "linear-gradient(135deg, #7c3aed 0%, #f97316 100%)", color: "#fff" },
      ghost: { background: "rgba(255,255,255,0.05)", color: "#c4b5fd", border: "1px solid rgba(255,255,255,0.08)" },
      outline: { background: "transparent", color: "#8888aa", border: "1px solid rgba(255,255,255,0.1)" },
      danger: { background: "rgba(248,113,113,0.12)", color: "#f87171", border: "1px solid rgba(248,113,113,0.2)" },
    };

    return (
      <button
        ref={ref}
        className={cn(base, sizes[size], className)}
        style={{ ...variantStyles[variant], ...style }}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="mr-2 h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export { Button };
