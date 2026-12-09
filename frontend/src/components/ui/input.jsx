import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl border border-[rgba(29,26,28,0.15)] bg-white/95 px-3.5 py-2 text-sm text-[#1d1a1c] shadow-xs transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#1d1a1c] placeholder:text-[#8a7f83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1a1c] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
