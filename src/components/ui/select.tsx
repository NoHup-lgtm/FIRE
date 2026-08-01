"use client";
import { cn } from "@/lib/utils";
import { SelectHTMLAttributes, forwardRef } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, children, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8888aa" }}>
            {label}
          </label>
        )}
        <select
          ref={ref}
          className={cn("input-dark w-full rounded-xl px-3.5 py-2.5 text-sm", className)}
          style={{ appearance: "none" }}
          {...props}
        >
          {children}
        </select>
        {error && <p className="mt-1.5 text-xs" style={{ color: "#f87171" }}>{error}</p>}
      </div>
    );
  }
);

Select.displayName = "Select";
export { Select };
