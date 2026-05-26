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

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [mailUsuario, setMailUsuario] = useState("");
  const [passwordUsuario, setPasswordUsuario] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const session = useSyncExternalStore(subscribeToAuthSession, getAuthSession, () => null);

  useEffect(() => {
    if (session) {
      router.replace("/dashboard");
    }
  }, [router, session]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const response = await apiFetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mailUsuario,
          passwordUsuario,
        }),
      });

      if (!response.ok) {
        setError(
          await readApiError(
            response,
            mode === "login" ? "No se pudo iniciar sesion." : "No se pudo registrar el usuario."
          )
        );
        return;
      }

      const nextSession = (await response.json()) as AuthSession;
      saveAuthSession(nextSession);
      if (mode === "register") {
        setSuccess("Usuario creado correctamente.");
      }
      router.replace("/dashboard");
    } catch {
      setError("No se pudo conectar con el backend.");
    } finally {
      setSubmitting(false);
    }
  };

  if (session) {
    return null;
  }

  return (
    <main className={styles.container}>
      <div className={styles.bgOrbs}>
        <div className={styles.orb1} />
        <div className={styles.orb2} />
        <div className={styles.orb3} />
      </div>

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
          SEGURIDAD <span className={styles.titleUtn}>UTN</span>
        </h1>
        <p className={styles.subtitle}>
          Gestion inteligente de autenticacion, sistemas, roles y permisos
        </p>

        <div className={styles.modeSwitch}>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === "login" ? styles.modeButtonActive : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
              setSuccess("");
            }}
          >
            Ingresar
          </button>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === "register" ? styles.modeButtonActive : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
              setSuccess("");
            }}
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
              value={mailUsuario}
              onChange={(event) => setMailUsuario(event.target.value)}
              placeholder="usuario@ejemplo.com"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="passwordUsuario">Contrasena</label>
            <input
              id="passwordUsuario"
              className="input-field"
              type="password"
              value={passwordUsuario}
              onChange={(event) => setPasswordUsuario(event.target.value)}
              placeholder="******"
              required
            />
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}
          {success ? <p className={styles.success}>{success}</p> : null}

          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting
              ? mode === "login"
                ? "Ingresando..."
                : "Registrando..."
              : mode === "login"
                ? "Ingresar"
                : "Crear usuario"}
          </button>
        </form>
      </section>
    </main>
  );
}
