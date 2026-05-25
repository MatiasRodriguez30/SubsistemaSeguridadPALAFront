export interface AuthSession {
  token: string;
  tipo: string;
  usuarioId: number;
  mailUsuario: string;
  roles: string[];
  permisos: string[];
}

const AUTH_STORAGE_KEY = "subsistemaSeguridad.auth";
const AUTH_CHANGE_EVENT = "subsistemaSeguridad.auth-change";
let cachedRawSession: string | null | undefined;
let cachedSession: AuthSession | null = null;

export function getAuthSession(): AuthSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) {
    cachedRawSession = null;
    cachedSession = null;
    return null;
  }

  if (raw === cachedRawSession) {
    return cachedSession;
  }

  try {
    cachedSession = JSON.parse(raw) as AuthSession;
    cachedRawSession = raw;
    return cachedSession;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    cachedRawSession = null;
    cachedSession = null;
    return null;
  }
}

export function saveAuthSession(session: AuthSession) {
  if (typeof window === "undefined") {
    return;
  }

  const raw = JSON.stringify(session);
  cachedRawSession = raw;
  cachedSession = session;
  window.localStorage.setItem(AUTH_STORAGE_KEY, raw);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function clearAuthSession() {
  if (typeof window === "undefined") {
    return;
  }

  cachedRawSession = null;
  cachedSession = null;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function subscribeToAuthSession(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handler = () => callback();
  window.addEventListener(AUTH_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);

  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
