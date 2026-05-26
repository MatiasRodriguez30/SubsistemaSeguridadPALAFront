import { getAuthSession } from "@/lib/auth";

export async function apiFetch(input: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const session = getAuthSession();

  if (session?.token && !headers.has("Authorization")) {
    headers.set("Authorization", `${session.tipo || "Bearer"} ${session.token}`);
  }

  return fetch(input, {
    ...init,
    headers,
  });
}

export async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as {
      message?: string;
      mensaje?: string;
      error?: string;
    };

    return payload.message ?? payload.mensaje ?? payload.error ?? fallback;
  } catch {
    return fallback;
  }
}
