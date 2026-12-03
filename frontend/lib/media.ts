import { API_URL } from "./config.js";

export const DEFAULT_MEDIA_FALLBACK = "/placeholder.svg";

export type MediaInput = File | string | null | undefined;

export interface MediaPreviewResult {
  url: string;
  isObjectUrl: boolean;
}

const BACKEND_MEDIA_ROOT_PREFIX_RE = /^\/media(?:\/|$)/i;

function cleanMediaString(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/^[\s`]+|[\s`]+$/g, "");
}

function normalizeOrigin(baseUrl?: string | null): string {
  const raw = cleanMediaString(baseUrl) || cleanMediaString(API_URL);
  return raw
    .replace(/\/+$/, "")
    .replace(/\/+api$/i, "")
    .replace(/\/+$/, "");
}

function collapseSlashesInPath(pathValue: string): string {
  const suffixIndex = pathValue.search(/[?#]/);
  if (suffixIndex === -1) {
    return pathValue.replace(/\/{2,}/g, "/");
  }
  const pathname = pathValue.slice(0, suffixIndex).replace(/\/{2,}/g, "/");
  const suffix = pathValue.slice(suffixIndex);
  return `${pathname}${suffix}`;
}

export function isBackendMediaPath(value: string): boolean {
  const cleaned = cleanMediaString(value);
  if (!cleaned || /^(?:https?:\/\/|blob:|data:)/i.test(cleaned)) return false;
  if (/^\/\/[^/]/.test(cleaned) && !/^\/\/media(?:\/|$)/i.test(cleaned)) return false;

  if (!cleaned.startsWith("/")) {
    return true;
  }

  const normalized = `/${collapseSlashesInPath(cleaned.replace(/^\/+/, ""))}`;
  return BACKEND_MEDIA_ROOT_PREFIX_RE.test(normalized);
}

/**
 * Returns `true` when `value` is a root-relative frontend path (served by Next.js `public/`
 * or Next static routes) rather than a backend `/media/...` path or backend object key.
 */
export function isFrontendPublicPath(value: string): boolean {
  const cleaned = cleanMediaString(value);
  if (!cleaned.startsWith("/")) return false;
  if (/^\/\/[^/]/.test(cleaned) && !/^\/\/media(?:\/|$)/i.test(cleaned)) return false;

  const normalized = `/${collapseSlashesInPath(cleaned.replace(/^\/+/, ""))}`;
  return !BACKEND_MEDIA_ROOT_PREFIX_RE.test(normalized);
}

/**
 * Resolve backend media keys, `/media/...` paths, absolute CDN/API URLs,
 * `blob:`/`data:` URLs, protocol-relative URLs, and frontend root-relative paths
 * into a browser-safe URL without double-prefixing or losing slashes.
 *
 * Ambiguous legacy note:
 * - Root-relative paths other than `/media/...` (such as `/favicon.ico`,
 *   `/office_images/...`, or `/banners/example.jpg`) are preserved as frontend paths.
 * - Backend-relative object keys without a leading slash (such as `team/a.jpg`,
 *   `certificates/iso.png`, or `GIS-services/2.png`) resolve against the backend origin.
 * - During component migration, if any legacy backend serializer emits a non-`/media/`
 *   leading-slash key, normalize it at the serializer/adapter boundary instead of
 *   overloading arbitrary frontend `/` paths.
 */
export function resolveMediaUrl(
  value?: string | null,
  fallback: string = DEFAULT_MEDIA_FALLBACK,
  baseUrl?: string
): string {
  const cleaned = cleanMediaString(value);
  if (!cleaned) return fallback;

  if (/^(?:https?:\/\/|blob:|data:)/i.test(cleaned)) {
    return cleaned;
  }

  // Preserve protocol-relative URLs (e.g. //cdn.example.com/a.jpg)
  if (/^\/\/[^/]/.test(cleaned) && !/^\/\/media(?:\/|$)/i.test(cleaned)) {
    return cleaned;
  }

  if (cleaned.startsWith("/")) {
    const normalizedPath = `/${collapseSlashesInPath(cleaned.replace(/^\/+/, ""))}`;
    if (!BACKEND_MEDIA_ROOT_PREFIX_RE.test(normalizedPath)) {
      return normalizedPath;
    }
    const origin = normalizeOrigin(baseUrl);
    return origin ? `${origin}${normalizedPath}` : normalizedPath;
  }

  const origin = normalizeOrigin(baseUrl);
  const normalizedKey = collapseSlashesInPath(cleaned.replace(/^\/+/, ""));
  return origin ? `${origin}/${normalizedKey}` : `/${normalizedKey}`;
}

/**
 * Create a browser object URL for a newly selected `File`.
 * Callers MUST invoke this from file-selection event handlers or effects (never inline
 * inside JSX render) and release the returned URL via `revokeFilePreviewUrl()` during cleanup.
 */
export function createFilePreviewUrl(
  file: File,
  fallback: string = DEFAULT_MEDIA_FALLBACK
): string {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    return fallback;
  }
  return URL.createObjectURL(file);
}

/**
 * Revoke a `blob:` preview URL when no longer needed.
 */
export function revokeFilePreviewUrl(url?: string | null): void {
  if (
    url &&
    url.startsWith("blob:") &&
    typeof URL !== "undefined" &&
    typeof URL.revokeObjectURL === "function"
  ) {
    URL.revokeObjectURL(url);
  }
}

/**
 * Resolve either a `File` (creating a preview object URL when supported) or a string path.
 * Callers handling `File` inputs MUST create previews inside event handlers or effects
 * and pass `result.url` to `revokeFilePreviewUrl()` when `result.isObjectUrl` is true.
 */
export function resolveMediaPreview(
  value: MediaInput,
  fallback: string = DEFAULT_MEDIA_FALLBACK,
  baseUrl?: string
): MediaPreviewResult {
  if (typeof File !== "undefined" && value instanceof File) {
    if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      return {
        url: URL.createObjectURL(value),
        isObjectUrl: true,
      };
    }
    return {
      url: fallback,
      isObjectUrl: false,
    };
  }

  return {
    url: resolveMediaUrl(typeof value === "string" ? value : null, fallback, baseUrl),
    isObjectUrl: false,
  };
}
