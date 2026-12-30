"use client";

import { useEffect, useState } from "react";
import { LOCAL_PORTRAIT_FALLBACK, normalizeImageUrl } from "@/lib/image-url";

interface SafeImageProps {
  src?: string | null;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  decoding?: "async" | "sync" | "auto";
}

export function SafeImage({
  src,
  fallbackSrc = LOCAL_PORTRAIT_FALLBACK,
  alt,
  className = "",
  loading,
  decoding,
}: SafeImageProps) {
  const normalizedPrimary = normalizeImageUrl(src, fallbackSrc);
  const normalizedFallback = normalizeImageUrl(
    fallbackSrc,
    LOCAL_PORTRAIT_FALLBACK
  );
  const [currentSrc, setCurrentSrc] = useState(normalizedPrimary);

  useEffect(() => {
    setCurrentSrc(normalizeImageUrl(src, normalizedFallback));
  }, [src, normalizedFallback]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      loading={loading}
      decoding={decoding}
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== normalizedFallback) {
          setCurrentSrc(normalizedFallback);
        } else if (currentSrc !== LOCAL_PORTRAIT_FALLBACK) {
          setCurrentSrc(LOCAL_PORTRAIT_FALLBACK);
        }
      }}
    />
  );
}
