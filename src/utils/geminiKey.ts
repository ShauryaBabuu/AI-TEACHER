// Centralized client-side Gemini API key management.
// The key never lives in source code or on the server's disk/env — it is
// entered by each user in their own browser and kept in localStorage only.

export const GEMINI_API_KEY_STORAGE_KEY = "gemini_api_key";

/** Read the raw stored key (or null if nothing is saved yet). */
export function getStoredApiKey(): string | null {
  try {
    const key = localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY);
    return key && key.trim().length > 0 ? key : null;
  } catch (e) {
    console.error("Failed to read Gemini API key from local storage:", e);
    return null;
  }
}

/** Whether a (non-empty) key currently exists in local storage. */
export function hasStoredApiKey(): boolean {
  return !!getStoredApiKey();
}

/** Persist a trimmed key to local storage. */
export function saveApiKey(rawKey: string): void {
  const key = rawKey.trim();
  localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, key);
}

/** Remove the stored key entirely. */
export function removeApiKey(): void {
  try {
    localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
  } catch (e) {
    console.error("Failed to remove Gemini API key from local storage:", e);
  }
}

/** Produces a masked preview like "AIzaSy••••••••wXyz" for display only. */
export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 6)}••••••••${trimmed.slice(-4)}`;
}

export interface ApiKeyValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
}

/**
 * Lightweight validation ping straight to the Gemini API (no SDK, no server
 * round-trip needed) — just enough to confirm the key is accepted before we
 * save it or wire it into a live session.
 */
export async function validateApiKey(rawKey: string): Promise<ApiKeyValidationResult> {
  const key = rawKey.trim();

  if (!key) {
    return { valid: false, error: "Please enter an API key." };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
      { method: "GET" }
    );

    if (res.ok) {
      return { valid: true };
    }

    if (res.status === 429) {
      // The key itself is legitimate — Google is just throttling it right now.
      return {
        valid: true,
        warning: "This key is valid, but is currently rate-limited by Google. It may be slow to respond at first.",
      };
    }

    let message = "This API key looks invalid. Please double-check it and try again.";
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      message = "This API key is invalid, expired, or not authorized for the Gemini API. Please check it and try again.";
    } else {
      try {
        const body = await res.json();
        const apiMsg = body?.error?.message as string | undefined;
        if (apiMsg) message = apiMsg;
      } catch {
        // Keep default message above if the error body isn't JSON.
      }
    }

    return { valid: false, error: message };
  } catch (err) {
    console.error("Gemini API key validation network error:", err);
    return {
      valid: false,
      error: "Couldn't reach Google's servers to verify this key. Please check your internet connection and try again.",
    };
  }
}
