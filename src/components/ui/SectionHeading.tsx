type SectionHeadingProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  align?: "left" | "center";
};

/** Concierge-style section heading: gold eyebrow, serif uppercase title. */
export function SectionHeading({
  title,
  eyebrow,
  description,
  align = "center",
}: SectionHeadingProps) {
  const centered = align === "center";

  return (
    <div className={["max-w-3xl", centered ? "mx-auto text-center" : "text-start"].join(" ")}>
      {eyebrow ? (
        <p className={["lux-eyebrow flex items-center gap-3", centered ? "justify-center" : ""].join(" ")}>
          <span className="lux-rule" aria-hidden="true" />
          {eyebrow}
          {centered ? <span className="lux-rule" aria-hidden="true" /> : null}
        </p>
      ) : null}
      <h2 className="lux-display mt-5 text-[2.3rem] sm:text-5xl">{title}</h2>
      {description ? (
        <p className={["mt-5 text-base leading-8 opacity-75", centered ? "mx-auto max-w-2xl" : ""].join(" ")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
