import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, intro, align = "center", className }: { eyebrow?: string; title: string; intro?: string; align?: "center" | "left"; className?: string }) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "", "max-w-2xl", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-4xl leading-[1.1] sm:text-5xl">{title}</h2>
      <div className={cn("gold-rule mt-5", align === "center" && "mx-auto")} />
      {intro && <p className="mt-5 text-[15px] leading-7 text-muted">{intro}</p>}
    </div>
  );
}
