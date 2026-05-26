"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./rol.module.css";
import { apiFetch, readApiError } from "@/lib/api";

interface Rol {
  id: number;
  nombreRol: string;
  descripcionRol: string;
  esPredeterminada: boolean;
  activo: boolean;
}

interface Permiso {
  id: number;
  nombrePermiso: string;
  activo: boolean;
  sistemaId: number;
}

interface RolPerm {
  id: number;
  rolId: number;
  permisoId: number;
}

export default function RolPage() {
  const { id, roleId } = useParams<{ id: string; roleId: string }>();
  const router = useRouter();
  const sistemaId = Number(id);
  const rolId = Number(roleId);

  const [rol, setRol] = useState<Rol | null>(null);
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [rolPerms, setRolPerms] = useState<RolPerm[]>([]);
  const [loading, setLoading] = useState(true);

  // Crear permiso
  const [newPerm, setNewPerm] = useState("");
  const [creatingPerm, setCreatingPerm] = useState(false);
  const [permError, setPermError] = useState("");

  // Editar permiso
  const [editingPermisoId, setEditingPermisoId] = useState<number | null>(null);
  const [editPermisoNombre, setEditPermisoNombre] = useState("");
  const [savingPermisoId, setSavingPermisoId] = useState<number | null>(null);
  const [deletingPermisoId, setDeletingPermisoId] = useState<number | null>(null);
  const [permisoActionError, setPermisoActionError] = useState<Record<number, string>>({});

  // Editar rol
  const [editingRol, setEditingRol] = useState(false);
  const [editNombre, setEditNombre] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editEsPred, setEditEsPred] = useState(false);
  const [savingRol, setSavingRol] = useState(false);
  const [deletingRol, setDeletingRol] = useState(false);
  const [rolError, setRolError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rolResponse, permisosResponse, rolPermisosResponse] = await Promise.all([
        apiFetch(`/api/roles/${roleId}`),
        apiFetch("/api/permisos"),
        apiFetch("/api/rol-permisos"),
      ]);

      if (rolResponse.ok) {
        setRol((await rolResponse.json()) as Rol);
      }

      if (permisosResponse.ok) {
        const allPermisos = (await permisosResponse.json()) as Permiso[];
        setPermisos(allPermisos.filter((p) => p.sistemaId === sistemaId));
      }

      if (rolPermisosResponse.ok) {
        const allRolPermisos = (await rolPermisosResponse.json()) as RolPerm[];
        setRolPerms(allRolPermisos.filter((rp) => rp.rolId === rolId));
      }
    } finally {
      setLoading(false);
    }
  }, [rolId, roleId, sistemaId]);

  useEffect(() => {
    const timerId = window.setTimeout(() => { void loadAll(); }, 0);
    return () => window.clearTimeout(timerId);
  }, [loadAll]);

  const isAssigned = (permisoId: number) => rolPerms.some((rp) => rp.permisoId === permisoId);
  const getRolPerm = (permisoId: number) => rolPerms.find((rp) => rp.permisoId === permisoId);

  const assign = async (permisoId: number) => {
    await apiFetch("/api/rol-permisos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rolId, permisoId }),
    });
    await loadAll();
  };

  const revoke = async (rolPermisoId: number) => {
    await apiFetch(`/api/rol-permisos/${rolPermisoId}`, { method: "DELETE" });
    await loadAll();
  };

  const handleCreatePerm = async (event: React.FormEvent) => {
    event.preventDefault();
    setPermError("");
    setCreatingPerm(true);
    try {
      const response = await apiFetch("/api/permisos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombrePermiso: newPerm, sistemaId }),
      });
      if (!response.ok) { setPermError(await readApiError(response, "Error al crear permiso.")); return; }
      setNewPerm("");
      await loadAll();
    } catch { setPermError("Error de red."); }
    finally { setCreatingPerm(false); }
  };

  // --- Editar permiso ---
  const startEditPermiso = (permiso: Permiso) => {
    setEditingPermisoId(permiso.id);
    setEditPermisoNombre(permiso.nombrePermiso);
    setPermisoActionError((prev) => { const n = { ...prev }; delete n[permiso.id]; return n; });
  };

  const handleSavePermiso = async (permisoId: number) => {
    setSavingPermisoId(permisoId);
    try {
      const response = await apiFetch(`/api/permisos/${permisoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombrePermiso: editPermisoNombre }),
      });
      if (!response.ok) {
        const errorMsg = await readApiError(response, "Error al guardar.");
        setPermisoActionError((prev) => ({ ...prev, [permisoId]: errorMsg }));
        return;
      }
      setEditingPermisoId(null);
      await loadAll();
    } catch { setPermisoActionError((prev) => ({ ...prev, [permisoId]: "Error de red." })); }
    finally { setSavingPermisoId(null); }
  };

  const handleDeletePermiso = async (permisoId: number) => {
    if (!confirm("¿Dar de baja este permiso? Se desasignará de todos los roles.")) return;
    setDeletingPermisoId(permisoId);
    try {
      const response = await apiFetch(`/api/permisos/${permisoId}`, { method: "DELETE" });
      if (!response.ok) {
        const errorMsg = await readApiError(response, "Error al dar de baja.");
        setPermisoActionError((prev) => ({ ...prev, [permisoId]: errorMsg }));
        return;
      }
      await loadAll();
    } catch { setPermisoActionError((prev) => ({ ...prev, [permisoId]: "Error de red." })); }
    finally { setDeletingPermisoId(null); }
  };

  // --- Editar / borrar rol ---
  const startEditRol = () => {
    if (!rol) return;
    setEditNombre(rol.nombreRol);
    setEditDesc(rol.descripcionRol || "");
    setEditEsPred(rol.esPredeterminada);
    setRolError("");
    setEditingRol(true);
  };

  const handleSaveRol = async () => {
    setSavingRol(true);
    try {
      const response = await apiFetch(`/api/roles/${rolId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombreRol: editNombre, descripcionRol: editDesc, esPredeterminada: editEsPred }),
      });
      if (!response.ok) { setRolError(await readApiError(response, "Error al guardar rol.")); return; }
      setEditingRol(false);
      await loadAll();
    } catch { setRolError("Error de red."); }
    finally { setSavingRol(false); }
  };

  const handleDeleteRol = async () => {
    if (!confirm("¿Dar de baja este rol? Los usuarios que lo tengan asignado perderán el acceso.")) return;
    setDeletingRol(true);
    try {
      const response = await apiFetch(`/api/roles/${rolId}`, { method: "DELETE" });
      if (!response.ok) { setRolError(await readApiError(response, "Error al dar de baja el rol.")); return; }
      router.replace(`/dashboard/system/${id}`);
    } catch { setRolError("Error de red."); }
    finally { setDeletingRol(false); }
  };

  if (loading) return <div className={styles.loading}>Cargando...</div>;
  if (!rol) return <div className={styles.loading}>Rol no encontrado.</div>;

  const assigned = permisos.filter((p) => isAssigned(p.id));
  const unassigned = permisos.filter((p) => !isAssigned(p.id));

  return (
    <div>
      <div className={styles.breadcrumb}>
        <Link href="/dashboard" className={styles.breadLink}>Sistemas</Link>
        <span className={styles.breadSep}>/</span>
        <Link href={`/dashboard/system/${id}`} className={styles.breadLink}>Sistema #{id}</Link>
        <span className={styles.breadSep}>/</span>
        <Link href={`/dashboard/system/${id}?tab=roles`} className={styles.breadLink}>Roles</Link>
        <span className={styles.breadSep}>/</span>
        <span>{rol.nombreRol}</span>
      </div>

      <div className={styles.header}>
        <div className={styles.rolIcon}>R</div>
        <div style={{ flex: 1 }}>
          {editingRol ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <input className="input-field" value={editNombre} onChange={(e) => setEditNombre(e.target.value)} placeholder="Nombre del rol" />
              <input className="input-field" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="Descripción" />
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}>
                <input type="checkbox" checked={editEsPred} onChange={(e) => setEditEsPred(e.target.checked)} />
                Predeterminado
              </label>
              {rolError ? <span className={styles.error}>{rolError}</span> : null}
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button type="button" className="btn-primary" onClick={() => void handleSaveRol()} disabled={savingRol}>
                  {savingRol ? "Guardando..." : "Guardar"}
                </button>
                <button type="button" className={styles.btnRevoke} onClick={() => setEditingRol(false)}>Cancelar</button>
              </div>
            </div>
          ) : (
            <>
              <h1 className={styles.rolTitle}>{rol.nombreRol}</h1>
              <p className={styles.rolDesc}>{rol.descripcionRol || "Sin descripcion"}</p>
              {rol.esPredeterminada ? <p className={styles.rolDesc}>Rol predeterminado del sistema.</p> : null}
              {rolError ? <span className={styles.error}>{rolError}</span> : null}
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
                <button type="button" className={styles.btnAssign} onClick={startEditRol}>Editar rol</button>
                <button type="button" className={styles.btnRevoke} onClick={() => void handleDeleteRol()} disabled={deletingRol}>
                  {deletingRol ? "Dando de baja..." : "Dar de baja rol"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className={styles.twoCol}>
        <section>
          <div className={styles.permSection}>
            <h2 className={styles.sectionTitle}>Permisos asignados ({assigned.length})</h2>
            {assigned.length === 0 ? (
              <p className={styles.empty}>Este rol no tiene permisos asignados.</p>
            ) : (
              <div className={styles.permList}>
                {assigned.map((permiso) => {
                  const rolPerm = getRolPerm(permiso.id);
                  if (!rolPerm) return null;
                  return (
                    <div key={permiso.id} className={`${styles.permRow} ${styles.permAssigned}`}>
                      {editingPermisoId === permiso.id ? (
                        <>
                          <input className="input-field" value={editPermisoNombre} onChange={(e) => setEditPermisoNombre(e.target.value)} style={{ flex: 1 }} />
                          <button className={styles.btnAssign} onClick={() => void handleSavePermiso(permiso.id)} disabled={savingPermisoId === permiso.id}>
                            {savingPermisoId === permiso.id ? "..." : "Guardar"}
                          </button>
                          <button className={styles.btnRevoke} onClick={() => setEditingPermisoId(null)}>Cancelar</button>
                        </>
                      ) : (
                        <>
                          <span className={styles.permName} style={{ flex: 1 }}>{permiso.nombrePermiso}</span>
                          <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button className={styles.btnAssign} onClick={() => startEditPermiso(permiso)}>Editar</button>
                            <button className={styles.btnRevoke} onClick={() => revoke(rolPerm.id)}>Revocar</button>
                            <button className={styles.btnRevoke} onClick={() => void handleDeletePermiso(permiso.id)} disabled={deletingPermisoId === permiso.id}>
                              {deletingPermisoId === permiso.id ? "..." : "Dar de baja"}
                            </button>
                          </div>
                        </>
                      )}
                      {permisoActionError[permiso.id] ? <span className={styles.error}>{permisoActionError[permiso.id]}</span> : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.permSection}>
            <h2 className={styles.sectionTitle}>Permisos disponibles ({unassigned.length})</h2>
            {unassigned.length === 0 && permisos.length > 0 ? <p className={styles.empty}>Todos los permisos del sistema ya estan asignados.</p> : null}
            {permisos.length === 0 ? <p className={styles.empty}>No hay permisos en este sistema. Crea uno desde el panel lateral.</p> : null}
            {unassigned.length > 0 ? (
              <div className={styles.permList}>
                {unassigned.map((permiso) => (
                  <div key={permiso.id} className={styles.permRow}>
                    {editingPermisoId === permiso.id ? (
                      <>
                        <input className="input-field" value={editPermisoNombre} onChange={(e) => setEditPermisoNombre(e.target.value)} style={{ flex: 1 }} />
                        <button className={styles.btnAssign} onClick={() => void handleSavePermiso(permiso.id)} disabled={savingPermisoId === permiso.id}>
                          {savingPermisoId === permiso.id ? "..." : "Guardar"}
                        </button>
                        <button className={styles.btnRevoke} onClick={() => setEditingPermisoId(null)}>Cancelar</button>
                      </>
                    ) : (
                      <>
                        <span className={styles.permName} style={{ flex: 1 }}>{permiso.nombrePermiso}</span>
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                          <button className={styles.btnAssign} onClick={() => assign(permiso.id)}>Asignar</button>
                          <button className={styles.btnAssign} onClick={() => startEditPermiso(permiso)}>Editar</button>
                          <button className={styles.btnRevoke} onClick={() => void handleDeletePermiso(permiso.id)} disabled={deletingPermisoId === permiso.id}>
                            {deletingPermisoId === permiso.id ? "..." : "Dar de baja"}
                          </button>
                        </div>
                      </>
                    )}
                    {permisoActionError[permiso.id] ? <span className={styles.error}>{permisoActionError[permiso.id]}</span> : null}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <aside>
          <div className={styles.formCard}>
            <h3 className={styles.formTitle}>Nuevo Permiso</h3>
            <p className={styles.formHint}>Los permisos pertenecen al sistema y luego pueden asignarse al rol.</p>
            <form onSubmit={handleCreatePerm}>
              <div className={styles.field}>
                <label>Nombre del Permiso</label>
                <input
                  className="input-field"
                  placeholder="Ej. LEER_REPORTES"
                  value={newPerm}
                  onChange={(event) => setNewPerm(event.target.value)}
                  required
                />
              </div>
              {permError ? <p className={styles.error}>{permError}</p> : null}
              <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={creatingPerm}>
                {creatingPerm ? "Creando..." : "Crear Permiso"}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
