export const LOCAL_PORTRAIT_FALLBACK = "/candidate-fallback.svg";

export function normalizeImageUrl(
  raw: string | null | undefined,
  fallback: string = LOCAL_PORTRAIT_FALLBACK
): string {
  const value = (raw || "").trim();
  if (!value) return fallback;

  // Support local paths and data/blob URIs
  if (
    value.startsWith("/") ||
    value.startsWith("data:image/") ||
    value.startsWith("blob:")
  ) {
    return value;
  }

  // Convert Google Drive share links into embeddable thumbnail URLs
  const driveFileMatch = value.match(
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1200`;
  }
  const driveOpenMatch = value.match(
    /drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i
  );
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveOpenMatch[1]}&sz=w1200`;
  }

  // Upgrade plain http:// to https:// to prevent mixed-content blocking
  if (value.startsWith("http://") && !value.startsWith("http://localhost")) {
    return `https://${value.slice("http://".length)}`;
  }

  if (value.startsWith("https://")) {
    return value;
  }

  return fallback;
}
