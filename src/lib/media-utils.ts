import type { ContentMedia } from "@/lib/content-types";

export type ThumbnailSize = "small" | "medium" | "large" | "xlarge";

export function getThumbnailUrl(
  mediaId: string | null | undefined,
  _size: ThumbnailSize = "medium",
): string | null {
  if (!mediaId) return null;
  if (
    mediaId.startsWith("/") ||
    mediaId.startsWith("http://") ||
    mediaId.startsWith("https://")
  ) {
    return mediaId;
  }
  return null;
}

export function getMediaUrl(mediaId: string | null | undefined): string | null {
  return getThumbnailUrl(mediaId);
}

export function getSafeImageUrl(
  media:
    | Partial<ContentMedia>
    | { id?: string; url?: string; mime_type?: string; mimeType?: string }
    | null
    | undefined,
  size: ThumbnailSize = "medium",
): string | null {
  if (!media) return null;
  if ("url" in media && typeof media.url === "string" && media.url) {
    return media.url;
  }
  return getThumbnailUrl(media.id, size);
}
