"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./layout.module.css";
import { clearAuthSession, getAuthSession, subscribeToAuthSession } from "@/lib/auth";
import { applyTheme, getStoredTheme, saveTheme, type ThemeMode } from "@/lib/theme";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSyncExternalStore(subscribeToAuthSession, getAuthSession, () => null);
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());

  useEffect(() => {
    if (!session) {
      router.replace("/");
    }
  }, [router, session]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  if (!session) {
    return null;
  }

  const handleLogout = () => {
    clearAuthSession();
    router.replace("/");
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    applyTheme(nextTheme);
    saveTheme(nextTheme);
  };

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>
            <svg width="20" height="20" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="6" y1="20" x2="34" y2="20" />
              <line x1="20" y1="6" x2="20" y2="34" />
              <path d="M11 6 C11 16, 17 20, 20 20 C17 20, 11 24, 11 34" />
              <path d="M29 6 C29 16, 23 20, 20 20 C23 20, 29 24, 29 34" />
            </svg>
          </div>
          <Link href="/dashboard" className={styles.brandName}>
            SEGURIDAD <span className={styles.brandUtn}>UTN</span>
          </Link>
        </div>
        <nav className={styles.nav}>
          <Link href="/dashboard" className={`${styles.navLink} ${pathname === "/dashboard" ? styles.navActive : ""}`}>
            Sistemas
          </Link>
        </nav>
        <div className={styles.userPanel}>
          <button
            type="button"
            className={styles.themeButton}
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          >
            <span className={styles.themeDot} aria-hidden="true" />
            {theme === "dark" ? "Oscuro" : "Claro"}
          </button>
          <div className={styles.userMeta}>
            <span className={styles.userMail}>{session?.mailUsuario}</span>
          </div>
          <button type="button" className={styles.logoutButton} onClick={handleLogout}>
            Salir
          </button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
