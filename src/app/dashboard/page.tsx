"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { apiFetch, readApiError } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";

interface Sistema {
  id: number;
  nombreSistema: string;
  keySistema: string;
  activo: boolean;
  usuarioId: number;
}

export default function DashboardPage() {
  const [sistemas, setSistemas] = useState<Sistema[]>([]);
  const [loading, setLoading] = useState(true);
  const [nombre, setNombre] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [revealedKeys, setRevealedKeys] = useState<Record<number, boolean>>({});
  const session = getAuthSession();

  const toggleRevealKey = (id: number, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setRevealedKeys((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  useEffect(() => {
    apiFetch("/api/sistemas")
      .then((response) => (response.ok ? response.json() : []))
      .then((sistemasResponse) => {
        setSistemas(sistemasResponse);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!session?.usuarioId) {
      setError("No hay un usuario interno autenticado para asignar como responsable.");
      return;
    }

    setCreating(true);

    try {
      const response = await apiFetch("/api/sistemas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombreSistema: nombre,
          usuarioId: session.usuarioId,
        }),
      });

      if (!response.ok) {
        setError(await readApiError(response, "Error al crear el sistema."));
        return;
      }

      const created = (await response.json()) as Sistema;
      setSistemas((previous) => [...previous, created]);
      setNombre("");
    } catch {
      setError("Error de red.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>Sistemas</h1>
        <p className={styles.subtitle}>Selecciona un sistema para gestionar usuarios, roles y permisos.</p>
      </div>

      <div className={styles.layout}>
        <section className={styles.list}>
          {loading ? (
            <div className={styles.emptyState}>Cargando...</div>
          ) : sistemas.length === 0 ? (
            <div className={styles.emptyState}>
              <p>No hay sistemas registrados.</p>
              <p className={styles.hint}>Crea el primero usando el formulario.</p>
            </div>
          ) : (
            sistemas.map((sistema) => (
              <Link href={`/dashboard/system/${sistema.id}`} key={sistema.id} className={styles.card}>
                <div className={styles.cardAvatar}>{sistema.nombreSistema[0].toUpperCase()}</div>
                <div className={styles.cardBody}>
                  <h3 className={styles.cardName}>{sistema.nombreSistema}</h3>
                  <div className={styles.cardMeta} style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                    <span>Key:</span>
                    <code className={styles.keyDisplay}>
                      {revealedKeys[sistema.id] ? sistema.keySistema : "****************"}
                    </code>
                    <button
                      type="button"
                      className={styles.revealButton}
                      onClick={(event) => toggleRevealKey(sistema.id, event)}
                      title={revealedKeys[sistema.id] ? "Ocultar Key" : "Mostrar Key"}
                    >
                      {revealedKeys[sistema.id] ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
                          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                          <line x1="2" x2="22" y1="2" y2="22" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                    <span>- Responsable ID: {sistema.usuarioId}</span>
                  </div>
                </div>
                <span className={`${styles.badge} ${sistema.activo ? styles.green : styles.red}`}>
                  {sistema.activo ? "Activo" : "Inactivo"}
                </span>
                <span className={styles.chevron}>{">"}</span>
              </Link>
            ))
          )}
        </section>

        <aside className={styles.form}>
          <div className={styles.formCard}>
            <h2 className={styles.formTitle}>Nuevo Sistema</h2>
            <form onSubmit={handleCreate}>
              <div className={styles.field}>
                <label>Nombre del Sistema</label>
                <input
                  className="input-field"
                  placeholder="Ej. Portal PALA"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <label>Usuario Responsable</label>
                <input
                  className="input-field"
                  value={session?.mailUsuario || "Sin sesion iniciada"}
                  readOnly
                  disabled
                />
              </div>
              <p className={styles.hint}>
                El sistema se crea con el usuario interno logueado como responsable. La key se genera automaticamente.
              </p>
              {error ? <p className={styles.error}>{error}</p> : null}
              <button
                type="submit"
                className="btn-primary"
                style={{ width: "100%" }}
                disabled={creating || !session?.usuarioId}
              >
                {creating ? "Creando..." : "Crear Sistema"}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
