import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8888aa" }}>
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn("input-dark w-full rounded-xl px-3.5 py-2.5 text-sm", className)}
          style={error ? { borderColor: "rgba(248,113,113,0.5)" } : {}}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs" style={{ color: "#f87171" }}>{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
export { Input };
