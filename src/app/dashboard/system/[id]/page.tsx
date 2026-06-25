"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import styles from "./system.module.css";
import { apiFetch, readApiError } from "@/lib/api";

interface Sistema {
  id: number;
  nombreSistema: string;
  keySistema: string;
  activo: boolean;
}

interface Usuario {
  id: number;
  mailUsuario: string;
  fechaAltaUsuario: string;
  activo: boolean;
}

interface UsuarioSistema {
  id: number;
  usuarioId: number;
  sistemaId: number;
  fechaAltaUsuarioSistema: string;
  activo: boolean;
}

interface Rol {
  id: number;
  nombreRol: string;
  descripcionRol: string;
  esPredeterminada: boolean;
  activo: boolean;
  sistemaId: number;
}

interface UsuarioRol {
  id: number;
  usuarioSistemaId: number | null;
  usuarioId: number | null;
  rolId: number;
  activo: boolean;
}

type ActiveTab = "usuarios" | "roles";

function AssignRolWidget({
  roles,
  onAssigned,
}: {
  roles: Rol[];
  onAssigned: (rolId: number) => Promise<string | null>;
}) {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleAssign = async () => {
    if (!selected) {
      setError("Selecciona un rol primero.");
      return;
    }

    setBusy(true);
    setError("");
    const assignError = await onAssigned(Number(selected));

    if (assignError) {
      setError(assignError);
    } else {
      setSelected("");
    }

    setBusy(false);
  };

  if (roles.length === 0) {
    return <span className={styles.assignEmpty}>No hay roles disponibles para asignar.</span>;
  }

  return (
    <div className={styles.assignWidget}>
      <div className={styles.assignControls}>
        <select
          value={selected}
          onChange={(event) => {
            setSelected(event.target.value);
            setError("");
          }}
          className={styles.assignSelect}
        >
          <option value="" disabled>
            Elegir rol...
          </option>
          {roles.map((rol) => (
            <option key={rol.id} value={rol.id}>
              {rol.nombreRol}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAssign}
          disabled={busy || !selected}
          className={styles.btnAssign}
        >
          {busy ? "..." : "Asignar"}
        </button>
      </div>
      {error ? <span className={styles.inlineError}>{error}</span> : null}
    </div>
  );
}

export default function SystemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sistemaId = Number(id);

  const [tab, setTab] = useState<ActiveTab>(searchParams.get("tab") === "roles" ? "roles" : "usuarios");
  const [revealKey, setRevealKey] = useState(false);
  const [sistema, setSistema] = useState<Sistema | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [usuariosSistema, setUsuariosSistema] = useState<UsuarioSistema[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [usuarioRoles, setUsuarioRoles] = useState<UsuarioRol[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingSistema, setDeletingSistema] = useState(false);

  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creatingUsuarioSistema, setCreatingUsuarioSistema] = useState(false);
  const [usuarioSistemaError, setUsuarioSistemaError] = useState("");

  const [passwordDrafts, setPasswordDrafts] = useState<Record<number, string>>({});
  const [passwordBusyId, setPasswordBusyId] = useState<number | null>(null);
  const [deletingUsuarioSistemaId, setDeletingUsuarioSistemaId] = useState<number | null>(null);
  const [usuarioActionErrors, setUsuarioActionErrors] = useState<Record<number, string>>({});
  const [expandedUsuarioId, setExpandedUsuarioId] = useState<number | null>(null);
  const [manageTab, setManageTab] = useState<"roles" | "password" | "danger">("roles");

  const [newRolNombre, setNewRolNombre] = useState("");
  const [newRolDesc, setNewRolDesc] = useState("");
  const [newRolEsPredeterminado, setNewRolEsPredeterminado] = useState(false);
  const [creatingRol, setCreatingRol] = useState(false);
  const [rolError, setRolError] = useState("");

  const [editingRolId, setEditingRolId] = useState<number | null>(null);
  const [editRolNombre, setEditRolNombre] = useState("");
  const [editRolDesc, setEditRolDesc] = useState("");
  const [editRolEsPredeterminado, setEditRolEsPredeterminado] = useState(false);
  const [savingRolId, setSavingRolId] = useState<number | null>(null);
  const [deletingRolId, setDeletingRolId] = useState<number | null>(null);
  const [rolActionError, setRolActionError] = useState<Record<number, string>>({});

  const userMap = new Map(usuarios.map((usuario) => [usuario.id, usuario]));

  const loadAll = useCallback(async () => {
    setLoading(true);

    try {
      const [sistemaResponse, usuariosResponse, usuariosSistemaResponse, rolesResponse, usuarioRolesResponse] = await Promise.all([
        apiFetch(`/api/sistemas/${id}`),
        apiFetch("/api/usuarios"),
        apiFetch(`/api/usuario-sistemas?sistemaId=${sistemaId}`),
        apiFetch("/api/roles"),
        apiFetch("/api/usuario-roles"),
      ]);

      if (sistemaResponse.ok) {
        setSistema(await sistemaResponse.json());
      }

      const allUsuarios: Usuario[] = usuariosResponse.ok ? await usuariosResponse.json() : [];
      setUsuarios(allUsuarios);

      const cuentasSistema: UsuarioSistema[] = usuariosSistemaResponse.ok ? await usuariosSistemaResponse.json() : [];
      setUsuariosSistema(cuentasSistema);

      const allRoles: Rol[] = rolesResponse.ok ? await rolesResponse.json() : [];
      const rolesDelSistema = allRoles.filter((rol) => rol.sistemaId === sistemaId);
      setRoles(rolesDelSistema);

      const roleIds = new Set(rolesDelSistema.map((rol) => rol.id));
      const usuarioSistemaIds = new Set(cuentasSistema.map((usuarioSistema) => usuarioSistema.id));
      const allUsuarioRoles: UsuarioRol[] = usuarioRolesResponse.ok ? await usuarioRolesResponse.json() : [];

      setUsuarioRoles(
        allUsuarioRoles.filter(
          (usuarioRol) =>
            usuarioRol.activo &&
            usuarioRol.usuarioSistemaId !== null &&
            usuarioSistemaIds.has(usuarioRol.usuarioSistemaId) &&
            roleIds.has(usuarioRol.rolId)
        )
      );
    } finally {
      setLoading(false);
    }
  }, [id, sistemaId]);

  useEffect(() => {
    if (Number.isNaN(sistemaId)) {
      return;
    }

    const timerId = window.setTimeout(() => {
      void loadAll();
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [loadAll, sistemaId]);

  const getRolesDeUsuarioSistema = (usuarioSistemaId: number) => {
    return usuarioRoles
      .filter((usuarioRol) => usuarioRol.usuarioSistemaId === usuarioSistemaId)
      .map((assignment) => {
        const rol = roles.find((candidate) => candidate.id === assignment.rolId);
        return rol ? { assignment, rol } : null;
      })
      .filter((value): value is { assignment: UsuarioRol; rol: Rol } => value !== null);
  };

  const clearUsuarioActionError = (usuarioSistemaId: number) => {
    setUsuarioActionErrors((previous) => {
      if (!(usuarioSistemaId in previous)) {
        return previous;
      }

      const next = { ...previous };
      delete next[usuarioSistemaId];
      return next;
    });
  };

  const assignRol = async (usuarioSistema: UsuarioSistema, rolId: number) => {
    clearUsuarioActionError(usuarioSistema.id);

    try {
      const response = await apiFetch("/api/usuario-roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId: usuarioSistema.usuarioId, rolId }),
      });

      if (!response.ok) {
        return await readApiError(response, `Error del servidor (${response.status})`);
      }

      await loadAll();
      return null;
    } catch {
      return "Error de red al asignar rol.";
    }
  };

  const revokeRol = async (usuarioSistemaId: number, usuarioRolId: number) => {
    clearUsuarioActionError(usuarioSistemaId);

    try {
      const response = await apiFetch(`/api/usuario-roles/${usuarioRolId}`, { method: "DELETE" });

      if (!response.ok) {
        const errorMessage = await readApiError(response, "No se pudo revocar el rol.");
        setUsuarioActionErrors((previous) => ({
          ...previous,
          [usuarioSistemaId]: errorMessage,
        }));
        return;
      }

      await loadAll();
    } catch {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "Error de red al revocar rol.",
      }));
    }
  };

  const handleDeleteSistema = async () => {
    if (!confirm("¿Está seguro de que desea eliminar este sistema y todos sus datos asociados? Esta acción no se puede deshacer.")) return;
    setDeletingSistema(true);
    try {
      const response = await apiFetch(`/api/sistemas/${sistemaId}`, { method: "DELETE" });
      if (!response.ok) {
        alert(await readApiError(response, "Error al eliminar el sistema."));
        setDeletingSistema(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      alert("Error de red al intentar eliminar el sistema.");
      setDeletingSistema(false);
    }
  };

  const handleCreateUserSystem = async (event: React.FormEvent) => {
    event.preventDefault();
    setUsuarioSistemaError("");

    const normalizedEmail = newEmail.trim().toLowerCase();

    if (!normalizedEmail) {
      setUsuarioSistemaError("El email es obligatorio.");
      return;
    }

    if (newPassword.length < 8) {
      setUsuarioSistemaError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      setUsuarioSistemaError("La contraseña debe contener al menos una letra mayúscula.");
      return;
    }
    if (!/[a-z]/.test(newPassword)) {
      setUsuarioSistemaError("La contraseña debe contener al menos una letra minúscula.");
      return;
    }

    const existingUsuario = usuarios.find((usuario) => usuario.mailUsuario.toLowerCase() === normalizedEmail);
    const existingUsuarioSistema = usuariosSistema.find((usuarioSistema) => {
      const usuario = userMap.get(usuarioSistema.usuarioId);
      return usuario?.mailUsuario.toLowerCase() === normalizedEmail;
    });

    if (existingUsuarioSistema) {
      setUsuarioSistemaError("Ese usuario ya tiene una cuenta activa en este sistema.");
      return;
    }

    setCreatingUsuarioSistema(true);

    try {
      let usuarioId = existingUsuario?.id;

      if (!usuarioId) {
        const createUsuarioResponse = await apiFetch("/api/usuarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mailUsuario: normalizedEmail, passwordUsuario: newPassword }),
        });

        if (!createUsuarioResponse.ok) {
          setUsuarioSistemaError(await readApiError(createUsuarioResponse, "Error al crear usuario base."));
          return;
        }

        const createdUsuario = (await createUsuarioResponse.json()) as Usuario;
        usuarioId = createdUsuario.id;
      }

      const createUsuarioSistemaResponse = await apiFetch("/api/usuario-sistemas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuarioId,
          sistemaId,
          passwordUsuarioSistema: newPassword,
        }),
      });

      if (!createUsuarioSistemaResponse.ok) {
        setUsuarioSistemaError(await readApiError(createUsuarioSistemaResponse, "Error al crear cuenta del sistema."));
        return;
      }

      setNewEmail("");
      setNewPassword("");
      await loadAll();
    } catch {
      setUsuarioSistemaError("Error de red.");
    } finally {
      setCreatingUsuarioSistema(false);
    }
  };

  const handleUpdatePassword = async (usuarioSistemaId: number) => {
    clearUsuarioActionError(usuarioSistemaId);

    const password = (passwordDrafts[usuarioSistemaId] || "").trim();

    if (password.length < 8) {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "La contraseña debe tener al menos 8 caracteres.",
      }));
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "La contraseña debe contener al menos una letra mayúscula.",
      }));
      return;
    }
    if (!/[a-z]/.test(password)) {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "La contraseña debe contener al menos una letra minúscula.",
      }));
      return;
    }

    setPasswordBusyId(usuarioSistemaId);

    try {
      const response = await apiFetch(`/api/usuario-sistemas/${usuarioSistemaId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passwordUsuarioSistema: password }),
      });

      if (!response.ok) {
        const errorMessage = await readApiError(response, "No se pudo actualizar la contraseña.");
        setUsuarioActionErrors((previous) => ({
          ...previous,
          [usuarioSistemaId]: errorMessage,
        }));
        return;
      }

      setPasswordDrafts((previous) => ({
        ...previous,
        [usuarioSistemaId]: "",
      }));
      await loadAll();
    } catch {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "Error de red al actualizar la contraseña.",
      }));
    } finally {
      setPasswordBusyId(null);
    }
  };

  const handleDeleteUsuarioSistema = async (usuarioSistemaId: number) => {
    clearUsuarioActionError(usuarioSistemaId);
    setDeletingUsuarioSistemaId(usuarioSistemaId);

    try {
      const response = await apiFetch(`/api/usuario-sistemas/${usuarioSistemaId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorMessage = await readApiError(response, "No se pudo dar de baja la cuenta.");
        setUsuarioActionErrors((previous) => ({
          ...previous,
          [usuarioSistemaId]: errorMessage,
        }));
        return;
      }

      await loadAll();
    } catch {
      setUsuarioActionErrors((previous) => ({
        ...previous,
        [usuarioSistemaId]: "Error de red al dar de baja la cuenta.",
      }));
    } finally {
      setDeletingUsuarioSistemaId(null);
    }
  };

  const handleCreateRol = async (event: React.FormEvent) => {
    event.preventDefault();
    setRolError("");
    setCreatingRol(true);

    try {
      const response = await apiFetch("/api/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombreRol: newRolNombre,
          descripcionRol: newRolDesc,
          esPredeterminada: newRolEsPredeterminado,
          sistemaId,
        }),
      });

      if (!response.ok) {
        setRolError(await readApiError(response, "Error al crear rol."));
        return;
      }

      setNewRolNombre("");
      setNewRolDesc("");
      setNewRolEsPredeterminado(false);
      await loadAll();
    } catch {
      setRolError("Error de red.");
    } finally {
      setCreatingRol(false);
    }
  };

  const startEditRol = (rol: Rol) => {
    setEditingRolId(rol.id);
    setEditRolNombre(rol.nombreRol);
    setEditRolDesc(rol.descripcionRol || "");
    setEditRolEsPredeterminado(rol.esPredeterminada);
    setRolActionError((prev) => { const n = { ...prev }; delete n[rol.id]; return n; });
  };

  const cancelEditRol = () => setEditingRolId(null);

  const handleSaveRol = async (rolId: number) => {
    setSavingRolId(rolId);
    try {
      const response = await apiFetch(`/api/roles/${rolId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombreRol: editRolNombre,
          descripcionRol: editRolDesc,
          esPredeterminada: editRolEsPredeterminado,
        }),
      });
      if (!response.ok) {
        const errorMsg = await readApiError(response, "Error al guardar.");
        setRolActionError((prev) => ({ ...prev, [rolId]: errorMsg }));
        return;
      }
      setEditingRolId(null);
      await loadAll();
    } catch {
      setRolActionError((prev) => ({ ...prev, [rolId]: "Error de red." }));
    } finally {
      setSavingRolId(null);
    }
  };

  const handleDeleteRol = async (rolId: number) => {
    if (!confirm("¿Dar de baja este rol? Los usuarios que lo tengan asignado perderán el acceso.")) return;
    setDeletingRolId(rolId);
    try {
      const response = await apiFetch(`/api/roles/${rolId}`, { method: "DELETE" });
      if (!response.ok) {
        const errorMsg = await readApiError(response, "Error al dar de baja.");
        setRolActionError((prev) => ({ ...prev, [rolId]: errorMsg }));
        return;
      }
      await loadAll();
    } catch {
      setRolActionError((prev) => ({ ...prev, [rolId]: "Error de red." }));
    } finally {
      setDeletingRolId(null);
    }
  };

  if (loading) {
    return <div className={styles.loading}>Cargando datos del sistema...</div>;
  }

  if (!sistema) {
    return <div className={styles.loading}>Sistema no encontrado.</div>;
  }

  const cuentasConRoles = usuariosSistema.filter((usuarioSistema) => getRolesDeUsuarioSistema(usuarioSistema.id).length > 0).length;

  return (
    <div>
      <div className={styles.breadcrumb}>
        <Link href="/dashboard" className={styles.breadLink}>
          Sistemas
        </Link>
        <span className={styles.breadSep}>/</span>
        <span>{sistema.nombreSistema}</span>
      </div>

      <div className={styles.sysHeader}>
        <div className={styles.sysAvatar}>{sistema.nombreSistema[0].toUpperCase()}</div>
        <div>
          <h1 className={styles.sysTitle}>{sistema.nombreSistema}</h1>
          <div className={styles.sysMeta}>
            <span>Key:</span>
            <code className={styles.keyDisplay}>
              {revealKey ? sistema.keySistema : "****************"}
            </code>
            <button
              type="button"
              className={styles.revealButton}
              onClick={() => setRevealKey(!revealKey)}
              title={revealKey ? "Ocultar Key" : "Mostrar Key"}
            >
              {revealKey ? (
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
            <span className={`${styles.badge} ${sistema.activo ? styles.green : styles.red}`}>
              {sistema.activo ? "Activo" : "Inactivo"}
            </span>
            <button
              type="button"
              className={styles.dangerButton}
              style={{ marginLeft: "1rem", padding: "0.25rem 0.75rem", fontSize: "0.8rem", height: "fit-content" }}
              onClick={handleDeleteSistema}
              disabled={deletingSistema}
            >
              {deletingSistema ? "Eliminando..." : "Eliminar Sistema"}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.tabBar}>
        <button className={`${styles.tabBtn} ${tab === "usuarios" ? styles.tabActive : ""}`} onClick={() => setTab("usuarios")}>
          Usuarios
        </button>
        <button className={`${styles.tabBtn} ${tab === "roles" ? styles.tabActive : ""}`} onClick={() => setTab("roles")}>
          Roles
        </button>
      </div>

      {tab === "usuarios" ? (
        <div className={styles.tabContent}>
          <div className={styles.summaryGrid}>
            <article className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Cuentas del sistema</span>
              <strong className={styles.summaryValue}>{usuariosSistema.length}</strong>
            </article>
            <article className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Con roles asignados</span>
              <strong className={styles.summaryValue}>{cuentasConRoles}</strong>
            </article>
            <article className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Roles disponibles</span>
              <strong className={styles.summaryValue}>{roles.length}</strong>
            </article>
          </div>

          <div className={styles.twoCol}>
            <section>
              <div className={styles.sectionHead}>
                <div>
                  <h2 className={styles.sectionTitle}>Usuarios del sistema</h2>
                  <p className={styles.sectionCopy}>Cada fila representa una cuenta `UsuarioSistema` activa dentro de este sistema.</p>
                </div>
              </div>

              {usuariosSistema.length === 0 ? (
                <p className={styles.empty}>No hay cuentas activas en este sistema.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Cuenta</th>
                        <th>Alta en sistema</th>
                        <th>Estado</th>
                        <th>Roles</th>
                        <th>Gestion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuariosSistema.map((usuarioSistema) => {
                        const usuario = userMap.get(usuarioSistema.usuarioId);
                        const assignedRoles = getRolesDeUsuarioSistema(usuarioSistema.id);
                        const assignedRoleIds = new Set(assignedRoles.map(({ rol }) => rol.id));
                        const availableRoles = roles.filter((rol) => !assignedRoleIds.has(rol.id));
                        const actionError = usuarioActionErrors[usuarioSistema.id];

                        return (
                          <tr key={usuarioSistema.id}>
                            <td>
                              <div className={styles.accountCell}>
                                <span className={styles.tdEmail}>{usuario?.mailUsuario || `Usuario #${usuarioSistema.usuarioId}`}</span>
                                <span className={styles.subtleText}>Usuario ID #{usuarioSistema.usuarioId}</span>
                              </div>
                            </td>
                            <td className={styles.tdDate}>
                              {new Date(usuarioSistema.fechaAltaUsuarioSistema).toLocaleDateString("es-AR")}
                            </td>
                            <td>
                              <span className={`${styles.pill} ${usuarioSistema.activo ? styles.green : styles.red}`}>
                                {usuarioSistema.activo ? "Activa" : "Baja"}
                              </span>
                            </td>
                            <td>
                              {assignedRoles.length > 0 ? (
                                <div className={styles.roleCluster}>
                                  {assignedRoles.map(({ assignment, rol }) => (
                                    <span key={assignment.id} className={styles.rolTag}>
                                      {rol.nombreRol}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className={styles.noRol}>Sin rol</span>
                              )}
                            </td>
                            <td className={styles.tdActions}>
                              {expandedUsuarioId === usuarioSistema.id && (
                                <>
                                  <div className={styles.manageOverlay} onClick={() => setExpandedUsuarioId(null)} />
                                  <div className={styles.managePanel}>
                                    <div className={styles.manageHeader}>
                                      <div className={styles.manageHeaderTop}>
                                        <div className={styles.manageHeaderInfo}>
                                          <span className={styles.manageHeaderEmail}>
                                            {usuario?.mailUsuario || `Usuario #${usuarioSistema.usuarioId}`}
                                          </span>
                                          <span className={styles.manageHeaderSub}>Gestión de accesos</span>
                                        </div>
                                        <button
                                          type="button"
                                          className={styles.closeButton}
                                          onClick={() => setExpandedUsuarioId(null)}
                                          title="Cerrar panel"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                      <div className={styles.manageTabs}>
                                        <button
                                          type="button"
                                          className={manageTab === "roles" ? styles.activeManageTab : styles.manageTab}
                                          onClick={() => setManageTab("roles")}
                                        >
                                          Roles
                                        </button>
                                        <button
                                          type="button"
                                          className={manageTab === "password" ? styles.activeManageTab : styles.manageTab}
                                          onClick={() => setManageTab("password")}
                                        >
                                          Contraseña
                                        </button>
                                        <button
                                          type="button"
                                          className={manageTab === "danger" ? styles.activeManageTab : styles.manageTab}
                                          onClick={() => setManageTab("danger")}
                                        >
                                          Baja
                                        </button>
                                      </div>
                                    </div>

                                    <div className={styles.manageContent}>
                                      {manageTab === "roles" && (
                                        <>
                                          <span className={styles.assignLabel}>Asignar nuevo rol</span>
                                          <AssignRolWidget
                                            roles={availableRoles}
                                            onAssigned={(rolId) => assignRol(usuarioSistema, rolId)}
                                          />
                                          {assignedRoles.length > 0 && (
                                            <>
                                              <hr className={styles.drawerDivider} />
                                              <div className={styles.assignWidget}>
                                                <span className={styles.assignLabel}>Roles activos</span>
                                                <div className={styles.revokeList}>
                                                  {assignedRoles.map(({ assignment, rol }) => (
                                                    <button
                                                      key={assignment.id}
                                                      type="button"
                                                      className={styles.btnRevoke}
                                                      onClick={() => void revokeRol(usuarioSistema.id, assignment.id)}
                                                    >
                                                      Revocar {rol.nombreRol}
                                                    </button>
                                                  ))}
                                                </div>
                                              </div>
                                            </>
                                          )}
                                        </>
                                      )}

                                      {manageTab === "password" && (
                                        <div className={styles.passwordBlock}>
                                          <span className={styles.passwordBlockLabel}>Actualizar credencial</span>
                                          <input
                                            className={`input-field ${styles.passwordInput}`}
                                            type="password"
                                            placeholder="Nueva contraseña"
                                            value={passwordDrafts[usuarioSistema.id] || ""}
                                            onChange={(event) => {
                                              const nextValue = event.target.value;
                                              setPasswordDrafts((previous) => ({
                                                ...previous,
                                                [usuarioSistema.id]: nextValue,
                                              }));
                                              clearUsuarioActionError(usuarioSistema.id);
                                            }}
                                          />
                                          <ul className={styles.passwordHintsMini}>
                                            <li className={(passwordDrafts[usuarioSistema.id] || "").length >= 8 ? styles.hintOk : styles.hintPending}>Mínimo 8 caracteres</li>
                                            <li className={/[A-Z]/.test(passwordDrafts[usuarioSistema.id] || "") ? styles.hintOk : styles.hintPending}>Al menos una mayúscula</li>
                                            <li className={/[a-z]/.test(passwordDrafts[usuarioSistema.id] || "") ? styles.hintOk : styles.hintPending}>Al menos una minúscula</li>
                                          </ul>
                                          <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            onClick={() => void handleUpdatePassword(usuarioSistema.id)}
                                            disabled={passwordBusyId === usuarioSistema.id}
                                            style={{ marginTop: '0.5rem' }}
                                          >
                                            {passwordBusyId === usuarioSistema.id ? "Guardando..." : "Cambiar contraseña"}
                                          </button>
                                        </div>
                                      )}

                                      {manageTab === "danger" && (
                                        <div className={styles.dangerWarningBox}>
                                          <p className={styles.dangerWarningText}>
                                            <strong>Advertencia:</strong> Dar de baja a este usuario del sistema. Perderá todos sus roles y accesos permanentemente.
                                          </p>
                                          <button
                                            type="button"
                                            className={styles.dangerButton}
                                            onClick={() => void handleDeleteUsuarioSistema(usuarioSistema.id)}
                                            disabled={deletingUsuarioSistemaId === usuarioSistema.id}
                                          >
                                            {deletingUsuarioSistemaId === usuarioSistema.id ? "Dando de baja..." : "Dar de baja definitivamente"}
                                          </button>
                                        </div>
                                      )}

                                      {actionError ? <span className={styles.inlineError}>{actionError}</span> : null}
                                    </div>
                                  </div>
                                </>
                              )}
                              {expandedUsuarioId !== usuarioSistema.id && (
                                <button
                                  type="button"
                                  className={styles.secondaryButton}
                                  onClick={() => {
                                    setExpandedUsuarioId(usuarioSistema.id);
                                    setManageTab("roles"); // Reset a la pestaña por defecto
                                  }}
                                >
                                  Administrar
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside>
              <div className={styles.formCard}>
                <h3 className={styles.formTitle}>Alta manual de UsuarioSistema</h3>
                <p className={styles.formCopy}>
                  Si el email ya existe como `Usuario`, se reutiliza y se crea solo la cuenta dentro de este sistema.
                </p>
                <form onSubmit={handleCreateUserSystem}>
                  <div className={styles.field}>
                    <label>Email</label>
                    <input
                      className="input-field"
                      type="email"
                      placeholder="usuario@ejemplo.com"
                      value={newEmail}
                      onChange={(event) => setNewEmail(event.target.value)}
                      required
                    />
                  </div>
                  <div className={styles.field}>
                    <label>
                      Password del sistema <span className={styles.hint}>(min. 6 caracteres)</span>
                    </label>
                    <input
                      className="input-field"
                      type="password"
                      placeholder="******"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                    />
                  </div>
                  {usuarioSistemaError ? <p className={styles.error}>{usuarioSistemaError}</p> : null}
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: "100%" }}
                    disabled={creatingUsuarioSistema}
                  >
                    {creatingUsuarioSistema ? "Creando..." : "Crear UsuarioSistema"}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <div className={styles.tabContent}>
          <div className={styles.twoCol}>
            <section>
              <h2 className={styles.sectionTitle}>Roles del sistema</h2>
              {roles.length === 0 ? (
                <p className={styles.empty}>No hay roles en este sistema.</p>
              ) : (
                <div className={styles.roleList}>
                  {roles.map((rol) => (
                    <div key={rol.id} className={styles.roleCard}>
                      {editingRolId === rol.id ? (
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <input
                            className="input-field"
                            value={editRolNombre}
                            onChange={(e) => setEditRolNombre(e.target.value)}
                            placeholder="Nombre del rol"
                          />
                          <input
                            className="input-field"
                            value={editRolDesc}
                            onChange={(e) => setEditRolDesc(e.target.value)}
                            placeholder="Descripción"
                          />
                          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}>
                            <input
                              type="checkbox"
                              checked={editRolEsPredeterminado}
                              onChange={(e) => setEditRolEsPredeterminado(e.target.checked)}
                            />
                            Predeterminado
                          </label>
                          {rolActionError[rol.id] ? <span className={styles.inlineError}>{rolActionError[rol.id]}</span> : null}
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={() => void handleSaveRol(rol.id)} disabled={savingRolId === rol.id}>
                              {savingRolId === rol.id ? "Guardando..." : "Guardar"}
                            </button>
                            <button type="button" className={styles.secondaryButton} onClick={cancelEditRol}>Cancelar</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <Link href={`/dashboard/system/${id}/roles/${rol.id}`} style={{ display: "contents" }}>
                            <div className={styles.roleIcon}>R</div>
                            <div className={styles.roleBody}>
                              <h3 className={styles.roleName}>{rol.nombreRol}</h3>
                              <p className={styles.roleDesc}>{rol.descripcionRol || "Sin descripcion"}</p>
                              {rol.esPredeterminada ? <p className={styles.hint}>Rol predeterminado.</p> : null}
                            </div>
                            <span className={`${styles.pill} ${rol.activo ? styles.green : styles.red}`}>
                              {rol.activo ? "Activo" : "Inactivo"}
                            </span>
                          </Link>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginLeft: "0.5rem" }}>
                            <button type="button" className={styles.secondaryButton} onClick={() => startEditRol(rol)}>Editar</button>
                            <button type="button" className={styles.dangerButton} onClick={() => void handleDeleteRol(rol.id)} disabled={deletingRolId === rol.id}>
                              {deletingRolId === rol.id ? "..." : "Dar de baja"}
                            </button>
                            {rolActionError[rol.id] && !editingRolId ? <span className={styles.inlineError}>{rolActionError[rol.id]}</span> : null}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <aside>
              <div className={styles.formCard}>
                <h3 className={styles.formTitle}>Nuevo Rol</h3>
                <form onSubmit={handleCreateRol}>
                  <div className={styles.field}>
                    <label>Nombre del Rol</label>
                    <input
                      className="input-field"
                      placeholder="Ej. Administrador"
                      value={newRolNombre}
                      onChange={(event) => setNewRolNombre(event.target.value)}
                      required
                    />
                  </div>
                  <div className={styles.field}>
                    <label>Descripcion</label>
                    <textarea
                      className="input-field"
                      style={{ minHeight: "70px", fontFamily: "inherit", resize: "vertical" }}
                      placeholder="Ej. Acceso total al sistema..."
                      value={newRolDesc}
                      onChange={(event) => setNewRolDesc(event.target.value)}
                    />
                  </div>
                  <div className={styles.field}>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.6rem", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={newRolEsPredeterminado}
                        onChange={(event) => setNewRolEsPredeterminado(event.target.checked)}
                      />
                      Marcar como rol predeterminado
                    </label>
                  </div>
                  {rolError ? <p className={styles.error}>{rolError}</p> : null}
                  <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={creatingRol}>
                    {creatingRol ? "Creando..." : "Crear Rol"}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
