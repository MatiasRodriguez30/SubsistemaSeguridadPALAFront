# SEGURIDAD UTN - Frontend (Panel de Control)

Este es el frontend (aplicación web) del Subsistema de Seguridad y Gestión de Accesos (proyecto PALA - Universidad Tecnológica Nacional). Provee una interfaz gráfica de usuario administrativa para la gestión de sistemas, roles, permisos y credenciales de acceso.

## 🎨 Diseño y Estética

La aplicación cuenta con un rediseño completo de interfaz utilizando un esquema moderno, limpio y corporativo:
*   **Tema:** Minimalista de alto contraste (Blanco y Negro) con detalles y acentos en **Azul UTN** (`#0050b3`).
*   **Elementos Visuales:** Incorpora efectos sutiles de *Glassmorphism* (vidrio esmerilado) en las tarjetas de contenido y un entorno libre de distracciones.
*   **Iconografía:** Iconos y emotes SVG minimalistas y profesionales para la visualización de datos sensibles (ocultar/revelar claves).

## 🚀 Tecnologías Principales

*   **Framework Core:** Next.js 16 (App Router)
*   **Librería UI:** React 19
*   **Lenguaje:** TypeScript (Tipado estático robusto)
*   **Estilos:** Vanilla CSS / CSS Modules (`.module.css`), sin dependencias de frameworks CSS pesados en la ejecución principal, manteniendo una alta flexibilidad y control de diseño.
*   **Gestor de Paquetes:** `pnpm` (Estricto requerimiento para eficiencia y consistencia del proyecto).

## ⚙️ Requisitos Previos

*   Node.js versión 20 o superior.
*   Gestor de paquetes `pnpm` (Puedes instalarlo globalmente con `npm install -g pnpm`).

## 🛠️ Instalación y Ejecución Local

Para poder iniciar el panel de control, asegúrate de tener el [Backend (API REST)](../subsistemaSeguridadBack) funcionando.

1.  **Clonar el repositorio y ubicarse en el directorio del frontend:**
    ```bash
    cd subsistemaSeguridadFront
    ```

2.  **Instalar dependencias:**
    *Utilizar obligatoriamente pnpm según las directivas del proyecto:*
    ```bash
    pnpm install
    ```

3.  **Ejecutar el servidor de desarrollo (Development):**
    ```bash
    pnpm run dev
    ```
    La aplicación web iniciará por defecto en `http://localhost:3000`.

4.  **Construir y Compilar para Producción:**
    Antes de llevar el código a producción, asegúrate de verificar que compila correctamente:
    ```bash
    pnpm run build
    ```

5.  **Iniciar el entorno de Producción:**
    ```bash
    pnpm run start
    ```

## 📁 Estructura del Proyecto

*   `src/app/globals.css`: Contiene todas las variables de diseño, tipografías y el sistema de diseño central (modo claro, colores de la UTN).
*   `src/app/page.tsx`: Página de autenticación/Login de la aplicación.
*   `src/app/dashboard/`: Vistas de panel de control.
    *   `page.tsx`: Panel principal. Lista todos los sistemas y permite registrar nuevos sistemas internos.
    *   `system/[id]/page.tsx`: Vista en detalle de un sistema. Incluye pestañas para administrar Usuarios asociados (y sus roles), contraseñas independientes, alta y baja de cuentas, eliminación del sistema y gestión del CRUD de Roles por sistema.
*   `src/lib/`: Módulos de utilidad para la API interna (`api.ts`) y la gestión de la sesión de autenticación.
