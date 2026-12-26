import Image from "next/image";

type BrandMarkProps = {
  size?: number;
  className?: string;
  priority?: boolean;
  alt?: string;
};

export function BrandMark({
  size = 40,
  className = "",
  priority = false,
  alt = "",
}: BrandMarkProps) {
  return (
    <Image
      src="/kic-ikon.svg"
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      className={`object-contain ${className}`}
    />
  );
}
