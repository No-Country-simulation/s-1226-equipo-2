import Image from "next/image";
import Link from "next/link";

type BrandLogoSize = "header" | "auth";

interface BrandLogoProps {
  href?: string;
  size?: BrandLogoSize;
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, { width: number; height: number; img: string }> = {
  header: {
    width: 150,
    height: 30,
    img: "h-10 w-auto md:h-12",
  },
  auth: {
    width: 250,
    height: 51,
    img: "h-20 w-auto md:h-24",
  },
};

export function BrandLogo({
  href = "/",
  size = "auth",
  priority = false,
  className = "",
}: BrandLogoProps) {
  const config = SIZE_CLASSES[size];

  const image = (
    <Image
      src="/logo.png"
      alt="FieldFlow"
      width={config.width}
      height={config.height}
      className={config.img}
      priority={priority}
    />
  );

  const focusClasses =
    "inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-primary";

  if (!href) {
    return <span className={`${focusClasses} ${className}`}>{image}</span>;
  }

  return (
    <Link href={href} className={`${focusClasses} ${className}`}>
      {image}
    </Link>
  );
}