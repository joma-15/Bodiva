const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? "";

export const API_BASE_URL = String(rawBaseUrl).trim().replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

function extractErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const record = payload as Record<string, unknown>;
  const nested = record.error;
  if (nested && typeof nested === "object") {
    const nestedMessage = (nested as Record<string, unknown>).message;
    if (typeof nestedMessage === "string" && nestedMessage.trim()) {
      return nestedMessage.trim();
    }
  }
  if (typeof nested === "string" && nested.trim()) return nested.trim();
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message.trim();
  }
  return "";
}

function compactBody(raw: string): string {
  const withoutTags = raw
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const cleaned = withoutTags.replace(/\s+/g, " ").trim();
  if (!cleaned) return "empty response body";
  return cleaned.length > 400 ? `${cleaned.slice(0, 400)}…` : cleaned;
}

/** POST JSON and surface the real backend/network error instead of a generic message. */
export async function postApi<T>(path: string, body: unknown): Promise<T> {
  const url = apiUrl(path);
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    const detail =
      error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    throw new Error(
      `Could not reach the Bodiva backend at ${url} (${detail}). Check that the Render service is running and that VITE_API_BASE_URL points to its URL.`,
    );
  }

  const raw = await response.text();
  let payload: unknown = null;
  if (raw.trim()) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const statusText = response.statusText ? ` ${response.statusText}` : "";
    const serverMessage = extractErrorMessage(payload);
    throw new Error(
      `Plan request failed (HTTP ${response.status}${statusText}): ${
        serverMessage || compactBody(raw)
      }`,
    );
  }

  if (payload === null) {
    throw new Error(
      `Backend returned a non-JSON response (HTTP ${response.status}) from ${url}: ${compactBody(raw)}`,
    );
  }

  const payloadError = extractErrorMessage(payload);
  if (payloadError) {
    throw new Error(`Backend returned an error: ${payloadError}`);
  }

  const data = (payload as { data?: T }).data;
  if (data === undefined) {
    throw new Error(
      `Backend response from ${url} did not include a data field: ${compactBody(raw)}`,
    );
  }
  return data;
}
