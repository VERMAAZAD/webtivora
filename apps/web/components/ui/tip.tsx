import { useId } from "react";
import { cn } from "@/lib/utils";

/** CSS-only tooltip: shows on hover and keyboard focus, is announced via aria-describedby, and never traps the pointer. */
export function Tip({ label, children, className, side = "top" }: { label: string; children: React.ReactNode; className?: string; side?: "top" | "bottom" }) {
  const id = useId();
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      <span tabIndex={0} aria-describedby={id} className="cursor-help rounded-sm underline decoration-dotted decoration-muted-foreground/50 underline-offset-4 focus-visible:outline-2">{children}</span>
      <span id={id} role="tooltip" className={cn(
        "pointer-events-none absolute left-1/2 z-20 w-max max-w-[15rem] -translate-x-1/2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-normal leading-snug text-foreground opacity-0 shadow-xl transition-all duration-200 ease-out",
        side === "top" ? "bottom-full mb-2 translate-y-1 group-hover/tip:translate-y-0 group-focus-within/tip:translate-y-0" : "top-full mt-2 -translate-y-1 group-hover/tip:translate-y-0 group-focus-within/tip:translate-y-0",
        "group-hover/tip:opacity-100 group-focus-within/tip:opacity-100",
      )}>{label}</span>
    </span>
  );
}
