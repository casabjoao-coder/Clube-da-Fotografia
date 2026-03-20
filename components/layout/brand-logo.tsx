import Image from "next/image";

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className={compact ? "brand-lockup brand-lockup-compact" : "brand-lockup"}>
      <Image
        src="/logo-fotografe-mais.png"
        alt="Fotografe Mais"
        width={2031}
        height={388}
        priority
        className="brand-logo-image"
      />
    </div>
  );
}
