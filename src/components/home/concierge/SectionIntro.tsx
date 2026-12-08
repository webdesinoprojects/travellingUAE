import { cn } from "@/lib/utils";

/** Eyebrow + serif display heading + optional lead, used by every section. */
export function SectionIntro({
  eyebrow,
  title,
  lead,
  align = "start",
  className,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: "start" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-3xl", className)}>
      <p
        className={cn(
          "lux-eyebrow flex items-center gap-3",
          align === "center" && "justify-center",
        )}
      >
        <span className="lux-rule" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="lux-display mt-5 text-[2.3rem] sm:text-5xl">{title}</h2>
      {lead ? (
        <p className="mt-5 text-base leading-8 opacity-75">{lead}</p>
      ) : null}
    </div>
  );
}
