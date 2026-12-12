import Image from "next/image";
import Link from "next/link";

export function Logo({
  href = "/",
  light = false,
  className = "",
}: {
  href?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center ${light ? "bg-white/95 px-2.5 py-1 shadow-sm" : ""} ${className}`}
    >
      <Image
        src="/greeneducationlogo.png"
        alt="Green Education"
        width={1774}
        height={887}
        priority
        className="h-10 w-auto object-contain"
      />
    </Link>
  );
}
