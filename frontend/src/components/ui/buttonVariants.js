import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "pressable inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#f39419] text-[#1d1a1c] hover:bg-[#e0820c] shadow-[0_8px_22px_rgba(243,148,25,0.28)]",
        ink:
          "bg-[#1d1a1c] text-white hover:bg-[#322b2f] shadow-[0_8px_22px_rgba(29,26,28,0.18)]",
        destructive:
          "bg-[#ff4d5e]/12 text-[#be123c] border border-[#ff4d5e]/35 hover:bg-[#ff4d5e] hover:text-white",
        outline:
          "border border-[rgba(29,26,28,0.18)] bg-white/75 text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white hover:border-[#1d1a1c]",
        secondary:
          "bg-[#fbe7da] text-[#1d1a1c] hover:bg-[#f7d9c6] border border-[rgba(29,26,28,0.1)]",
        ghost: "text-[#5c5156] hover:bg-[rgba(29,26,28,0.06)] hover:text-[#1d1a1c]",
        link: "text-[#b45309] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 rounded-full px-3.5 text-xs",
        lg: "h-11 rounded-full px-7",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
