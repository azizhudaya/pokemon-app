"use client";

import { useState, type ReactNode } from "react";

interface SpriteProps {
  src: string | null | undefined;
  /** Rendered width and height in px. */
  size: number;
  /** Shown when there is no image, or the host fails to serve it. */
  fallback?: ReactNode;
}

/** A Pokémon sprite from a third-party host, with a placeholder if it breaks. */
export function Sprite({ src, size, fallback = null }: SpriteProps) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // A fresh element per source: a reused one shows the previous Pokémon
      // until the new file has loaded.
      key={src}
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setBroken(src)}
      className="size-full object-contain"
    />
  );
}
