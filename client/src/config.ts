import deploymentConfig from "../deployment.config.json";

const TRAILING_SLASHES = /\/+$/;

function normalizeUrl(value: string): string {
  return value.trim().replace(TRAILING_SLASHES, "");
}

function resolveUrl(
  envValue: string | undefined,
  fallback: string,
): string {
  const candidate = envValue?.trim();
  return normalizeUrl(candidate || fallback);
}

/**
 * Deployment URLs for the frontend.
 *
 * Defaults live in client/deployment.config.json. Build-time environment
 * variables can override them without changing source code:
 * - VITE_API_BASE_URL (or legacy VITE_API_URL) for the backend API
 * - VITE_FRONTEND_URL for the public frontend origin
 */
export const API_BASE_URL = resolveUrl(
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL,
  deploymentConfig.apiBaseUrl,
);

export const FRONTEND_URL = resolveUrl(
  import.meta.env.VITE_FRONTEND_URL,
  deploymentConfig.frontendUrl,
);

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
