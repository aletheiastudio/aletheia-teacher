interface BrandLogoProps {
  size?: number;
  className?: string;
}

const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

export function BrandLogo({ size = 28, className = '' }: BrandLogoProps) {
  return (
    <img
      src={LOGO_SRC}
      alt="AletheiaTeacher logo"
      width={size}
      height={size}
      className={`brand-logo ${className}`.trim()}
      draggable={false}
    />
  );
}
