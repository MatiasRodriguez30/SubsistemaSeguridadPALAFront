"use client";

import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";
import { apiFetch, readApiError } from "@/lib/api";
import {
  getAuthSession,
  saveAuthSession,
  subscribeToAuthSession,
  type AuthSession,
} from "@/lib/auth";
import { applyTheme, getStoredTheme, saveTheme, type ThemeMode } from "@/lib/theme";

type AuthMode = "login" | "register" | "verify" | "forgot" | "reset";

interface RegisterResponse {
  usuarioId: number;
  mailUsuario: string;
  verificationRequired: boolean;
  message: string;
}

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());
  const [mailUsuario, setMailUsuario] = useState("");
  const [passwordUsuario, setPasswordUsuario] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [pendingMail, setPendingMail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const session = useSyncExternalStore(subscribeToAuthSession, getAuthSession, () => null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (session) {
      router.replace("/dashboard");
    }
  }, [router, session]);

  const clearFeedback = () => {
    setError("");
    setSuccess("");
  };

  const switchMode = (nextMode: AuthMode) => {
    clearFeedback();
    setMode(nextMode);
    setCodigo("");
    setNuevaPassword("");
    setShowPassword(false);
    setShowNewPassword(false);
    if (nextMode === "verify" && !mailUsuario && pendingMail) {
      setMailUsuario(pendingMail);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    applyTheme(nextTheme);
    saveTheme(nextTheme);
  };

  const handleLoginSubmit = async () => {
    const response = await apiFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mailUsuario, passwordUsuario }),
    });

    if (!response.ok) {
      const message = await readApiError(response, "No se pudo iniciar sesion.");
      if (response.status === 403 && message.toLowerCase().includes("verificar")) {
        setPendingMail(mailUsuario);
        setMode("verify");
        setSuccess("Antes de ingresar tenes que verificar el correo.");
        return;
      }
      setError(message);
      return;
    }

    const nextSession = (await response.json()) as AuthSession;
    saveAuthSession(nextSession);
    router.replace("/dashboard");
  };

  const validarPassword = (password: string): string | null => {
    if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
    if (!/[A-Z]/.test(password)) return "La contraseña debe contener al menos una letra mayúscula.";
    if (!/[a-z]/.test(password)) return "La contraseña debe contener al menos una letra minúscula.";
    return null;
  };

  const handleRegisterSubmit = async () => {
    const passwordError = validarPassword(passwordUsuario);
    if (passwordError) { setError(passwordError); return; }

    const response = await apiFetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mailUsuario, passwordUsuario }),
    });

    if (!response.ok) {
      setError(await readApiError(response, "No se pudo registrar el usuario."));
      return;
    }

    const body = (await response.json()) as RegisterResponse;
    setPendingMail(body.mailUsuario);
    setMailUsuario(body.mailUsuario);
    setPasswordUsuario("");
    setCodigo("");
    setMode("verify");
    setSuccess(body.message || "Enviamos un codigo al correo para verificar la cuenta.");
  };

  const handleVerifySubmit = async () => {
    const email = pendingMail || mailUsuario;
    const response = await apiFetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mailUsuario: email, codigo }),
    });

    if (!response.ok) {
      setError(await readApiError(response, "No se pudo verificar el correo."));
      return;
    }

    const nextSession = (await response.json()) as AuthSession;
    saveAuthSession(nextSession);
    router.replace("/dashboard");
  };

  const handleResendVerification = async () => {
    clearFeedback();
    setSubmitting(true);
    try {
      const email = pendingMail || mailUsuario;
      const response = await apiFetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mailUsuario: email }),
      });

      if (!response.ok) {
        setError(await readApiError(response, "No se pudo reenviar el codigo."));
        return;
      }

      const body = (await response.json()) as { message?: string };
      setSuccess(body.message || "Enviamos un nuevo codigo al correo.");
    } catch {
      setError("No se pudo conectar con el backend.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async () => {
    const response = await apiFetch("/api/auth/password/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mailUsuario }),
    });

    if (!response.ok) {
      setError(await readApiError(response, "No se pudo solicitar la recuperacion."));
      return;
    }

    const body = (await response.json()) as { message?: string };
    setPendingMail(mailUsuario);
    setCodigo("");
    setNuevaPassword("");
    setMode("reset");
    setSuccess(body.message || "Si el correo existe, enviamos un codigo de recuperacion.");
  };

  const handleResetSubmit = async () => {
    const passwordError = validarPassword(nuevaPassword);
    if (passwordError) { setError(passwordError); return; }

    const email = pendingMail || mailUsuario;
    const response = await apiFetch("/api/auth/password/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mailUsuario: email, codigo, nuevaPassword }),
    });

    if (!response.ok) {
      setError(await readApiError(response, "No se pudo cambiar la contraseña."));
      return;
    }

    const body = (await response.json()) as { message?: string };
    setPasswordUsuario("");
    setNuevaPassword("");
    setCodigo("");
    setMode("login");
    setSuccess(body.message || "La contraseña fue actualizada correctamente.");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    clearFeedback();

    try {
      if (mode === "login") {
        await handleLoginSubmit();
      } else if (mode === "register") {
        await handleRegisterSubmit();
      } else if (mode === "verify") {
        await handleVerifySubmit();
      } else if (mode === "forgot") {
        await handleForgotSubmit();
      } else {
        await handleResetSubmit();
      }
    } catch {
      setError("No se pudo conectar con el backend.");
    } finally {
      setSubmitting(false);
    }
  };

  if (session) {
    return null;
  }

  const isPasswordVisible = mode === "login" || mode === "register";
  const isCodeVisible = mode === "verify" || mode === "reset";
  const title = mode === "forgot" || mode === "reset" ? "RECUPERAR ACCESO" : "SEGURIDAD";

  return (
    <main className={styles.container}>
      <div className={styles.bgOrbs}>
        <div className={styles.orb1} />
        <div className={styles.orb2} />
        <div className={styles.orb3} />
      </div>

      <button
        type="button"
        className={styles.themeToggle}
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      >
        <span className={styles.themeIcon} aria-hidden="true" />
        <span>{theme === "dark" ? "Oscuro" : "Claro"}</span>
      </button>

      <section className={styles.card}>
        <div className={styles.logoContainer}>
          <div className={styles.logoEmblem}>
            <svg
              viewBox="0 0 40 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.svgSymbol}
            >
              <line x1="6" y1="20" x2="34" y2="20" />
              <line x1="20" y1="6" x2="20" y2="34" />
              <path d="M11 6 C11 16, 17 20, 20 20 C17 20, 11 24, 11 34" />
              <path d="M29 6 C29 16, 23 20, 20 20 C23 20, 29 24, 29 34" />
            </svg>
          </div>
          <div className={styles.logoText}>
            <span className={styles.logoAcronym}>UTN</span>
            <span className={styles.logoCaption}>UNIVERSIDAD TECNOLOGICA NACIONAL</span>
          </div>
        </div>

        <h1 className={styles.title}>
          {title} <span className={styles.titleUtn}>UTN</span>
        </h1>
        <p className={styles.subtitle}>
          {mode === "verify"
            ? "Ingresa el codigo que enviamos a tu correo"
            : mode === "forgot"
              ? "Solicita un codigo para cambiar tu contraseña"
              : mode === "reset"
                ? "Carga el codigo recibido y tu nueva contraseña"
                : "Gestion inteligente de autenticacion, sistemas, roles y permisos"}
        </p>

        <div className={styles.modeSwitch}>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === "login" ? styles.modeButtonActive : ""}`}
            onClick={() => switchMode("login")}
          >
            Ingresar
          </button>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === "register" ? styles.modeButtonActive : ""}`}
            onClick={() => switchMode("register")}
          >
            Registrarse
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="mailUsuario">Email</label>
            <input
              id="mailUsuario"
              className="input-field"
              type="email"
              value={mode === "verify" || mode === "reset" ? pendingMail || mailUsuario : mailUsuario}
              onChange={(event) => {
                setMailUsuario(event.target.value);
                setPendingMail("");
              }}
              placeholder="usuario@ejemplo.com"
              disabled={mode === "verify" || mode === "reset"}
              required
            />
          </div>

          {isPasswordVisible ? (
            <div className={styles.field}>
              <label htmlFor="passwordUsuario">Contraseña</label>
              <div className={styles.passwordControl}>
                <input
                  id="passwordUsuario"
                  className={`input-field ${styles.passwordInput}`}
                  type={showPassword ? "text" : "password"}
                  value={passwordUsuario}
                  onChange={(event) => setPasswordUsuario(event.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
              {mode === "register" && (
                <ul className={styles.passwordHints}>
                  <li className={passwordUsuario.length >= 8 ? styles.hintOk : styles.hintPending}>Mínimo 8 caracteres</li>
                  <li className={/[A-Z]/.test(passwordUsuario) ? styles.hintOk : styles.hintPending}>Al menos una mayúscula</li>
                  <li className={/[a-z]/.test(passwordUsuario) ? styles.hintOk : styles.hintPending}>Al menos una minúscula</li>
                </ul>
              )}
            </div>
          ) : null}

          {isCodeVisible ? (
            <div className={styles.field}>
              <label htmlFor="codigo">Codigo</label>
              <input
                id="codigo"
                className="input-field"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={codigo}
                onChange={(event) => setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                required
              />
            </div>
          ) : null}

          {mode === "reset" ? (
            <div className={styles.field}>
              <label htmlFor="nuevaPassword">Nueva contraseña</label>
              <div className={styles.passwordControl}>
                <input
                  id="nuevaPassword"
                  className={`input-field ${styles.passwordInput}`}
                  type={showNewPassword ? "text" : "password"}
                  value={nuevaPassword}
                  onChange={(event) => setNuevaPassword(event.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowNewPassword((current) => !current)}
                  aria-label={showNewPassword ? "Ocultar nueva contraseña" : "Mostrar nueva contraseña"}
                >
                  {showNewPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
              <ul className={styles.passwordHints}>
                <li className={nuevaPassword.length >= 8 ? styles.hintOk : styles.hintPending}>Mínimo 8 caracteres</li>
                <li className={/[A-Z]/.test(nuevaPassword) ? styles.hintOk : styles.hintPending}>Al menos una mayúscula</li>
                <li className={/[a-z]/.test(nuevaPassword) ? styles.hintOk : styles.hintPending}>Al menos una minúscula</li>
              </ul>
            </div>
          ) : null}

          {error ? <p className={styles.error}>{error}</p> : null}
          {success ? <p className={styles.success}>{success}</p> : null}

          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting
              ? "Procesando..."
              : mode === "login"
                ? "Ingresar"
                : mode === "register"
                  ? "Crear usuario"
                  : mode === "verify"
                    ? "Verificar correo"
                    : mode === "forgot"
                      ? "Enviar codigo"
                      : "Cambiar contraseña"}
          </button>

          <div className={styles.secondaryActions}>
            {mode === "login" ? (
              <button type="button" className={styles.textButton} onClick={() => switchMode("forgot")}>
                Olvide mi contraseña
              </button>
            ) : null}

            {mode === "verify" ? (
              <button type="button" className={styles.textButton} onClick={handleResendVerification} disabled={submitting}>
                Reenviar codigo
              </button>
            ) : null}

            {mode === "forgot" || mode === "reset" || mode === "verify" ? (
              <button type="button" className={styles.textButton} onClick={() => switchMode("login")}>
                Volver al ingreso
              </button>
            ) : null}
          </div>
        </form>
      </section>
    </main>
  );
}
