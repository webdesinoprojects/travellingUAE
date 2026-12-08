import Image from "next/image";
import Link from "next/link";

type BrandLogoProps = {
  tone?: "light" | "dark";
  size?: "xs" | "sm" | "md";
};

export function BrandLogo({ tone = "dark", size = "md" }: BrandLogoProps) {
  const isLight = tone === "light";
  const dimensions =
    size === "xs"
      ? { width: 128, height: 31, className: "h-[31px] w-[128px]" }
      : size === "sm"
        ? { width: 164, height: 40, className: "h-10 w-[164px]" }
        : { width: 210, height: 51, className: "h-[51px] w-[210px]" };

  return (
    <Link
      href="/"
      className={[
        "inline-flex items-center rounded-lg p-1.5 transition",
        // "light" sits on the always-dark header/footer: no plate needed.
        isLight ? "" : "bg-[#0c0b09] shadow-sm",
      ].join(" ")}
      aria-label="Fly Time home"
    >
      <Image
        src="/assets/brand/flytime-logo.png"
        alt="Fly Time"
        width={dimensions.width}
        height={dimensions.height}
        unoptimized
        className={dimensions.className}
      />
    </Link>
  );
}
