import React from "react";
import Link from "next/link";

const SIZE_CLASSES = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
  lg: "h-11 w-11",
} as const;

/**
 * Brand mascot logo for Secret Santa, Sorted.
 * Links to `/` by default; pass `href={null}` when nested inside a parent link.
 */
export function BrandLogo({
  size = "md",
  className = "",
  href = "/",
}: {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  href?: string | null;
}) {
  const image = (
    <img
      src="/logo.jpg"
      alt="Secret Santa, Sorted"
      className={`shrink-0 rounded-full border border-black/10 bg-[#FFF8EE] object-cover shadow-xs transition-transform duration-200 hover:-rotate-6 ${SIZE_CLASSES[size]} ${className}`}
    />
  );

  if (!href) return image;

  return (
    <Link
      href={href}
      aria-label="Secret Santa, Sorted home"
      className="inline-flex shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {image}
    </Link>
  );
}
