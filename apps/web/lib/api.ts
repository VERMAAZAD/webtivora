import type { ApiError } from "@webtivora/shared";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export class ApiRequestError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); }
}

// CSRF token is kept in memory only (never localStorage). Auth tokens live in HTTP-only cookies the browser JS cannot read.
let csrfToken: string | null = null;
export const setCsrfToken = (t: string | null) => { csrfToken = t; };
const NO_REFRESH = ["/auth/login", "/auth/refresh", "/auth/logout", "/auth/register", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email"];

async function raw(path: string, init?: RequestInit) {
  const method = init?.method ?? "GET";
  return fetch(`${API_BASE}${path}`, {
    ...init, credentials: "include", cache: "no-store",
    headers: { "Content-Type": "application/json", ...(csrfToken && method !== "GET" ? { "x-csrf-token": csrfToken } : {}), ...init?.headers },
  });
}

let refreshing: Promise<boolean> | null = null;
function refreshSession(): Promise<boolean> {
  refreshing ??= raw("/auth/refresh", { method: "POST" })
    .then(async (r) => { if (!r.ok) return false; setCsrfToken((await r.json()).data.csrfToken); return true; })
    .catch(() => false).finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res = await raw(path, init);
  if (res.status === 401 && !NO_REFRESH.includes(path) && (await refreshSession())) res = await raw(path, init); // one silent retry
  const body = await res.json().catch(() => null);
  if (!res.ok && !(body && body.success === true)) {
    const err = (body as ApiError | null)?.error;
    throw new ApiRequestError(res.status, err?.code ?? "UNKNOWN", err?.message ?? "Request failed", err?.details);
  }
  return body as T;
}

/** Authenticated file download (PDF/CSV) via fetch so the HTTP-only cookies are sent. */
export async function downloadFile(path: string, fallbackName: string) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include" });
  if (!res.ok) throw new ApiRequestError(res.status, "DOWNLOAD_FAILED", res.status === 404 ? "That report is no longer available." : "Download failed. Please try again.");
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? fallbackName;
  const a = document.createElement("a"); a.href = URL.createObjectURL(await res.blob()); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
