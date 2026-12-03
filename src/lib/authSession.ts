export const LOGIN_AT_COOKIE = "cybervault_login_at";
export const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours
export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;

/** Resolves the epoch ms timestamp when the current login session started. */
export function resolveLoginTimestampMs(
  cookieValue: string | undefined,
  lastSignInAt?: string | null
): number | null {
  if (cookieValue) {
    const parsed = Number(cookieValue);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  if (lastSignInAt) {
    const parsed = new Date(lastSignInAt).getTime();
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

export function isSessionExpired(
  loginTimestampMs: number | null,
  nowMs = Date.now()
): boolean {
  if (loginTimestampMs === null) return false;
  return nowMs - loginTimestampMs >= SESSION_MAX_AGE_MS;
}

export function setClientLoginCookie(timestampMs = Date.now()): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOGIN_AT_COOKIE}=${timestampMs}; path=/; max-age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function clearClientLoginCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LOGIN_AT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export function getClientLoginTimestampMs(): number | null {
  if (typeof document === "undefined") return null;
  const prefix = `${LOGIN_AT_COOKIE}=`;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!match) return null;
  const parsed = Number(match.slice(prefix.length));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
