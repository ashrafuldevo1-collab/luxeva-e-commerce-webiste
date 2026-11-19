"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

interface LuxImageProps {
  src: string;
  alt: string;
  className?: string;
  /** aspect ratio wrapper, e.g. "aspect-[3/4]" */
  wrapperClassName?: string;
  eager?: boolean;
}

/**
 * Cinematic image with graceful fade-in and skeleton shimmer.
 * Uses a plain <img> so any remote/uploaded URL works.
 * Handles the cached-image race where onLoad never fires:
 * on mount we check `img.complete` and reveal immediately.
 */
export function LuxImage({
  src,
  alt,
  className,
  wrapperClassName,
  eager = false,
}: LuxImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-muted", wrapperClassName)}>
      {!loaded && !failed && <div className="absolute inset-0 shimmer" />}
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-4xl text-gold/40">L</span>
        </div>
      ) : (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-700",
            loaded ? "opacity-100" : "opacity-0",
            className
          )}
        />
      )}
    </div>
  );
}
