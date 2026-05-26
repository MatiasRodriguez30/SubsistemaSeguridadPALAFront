# SEGURIDAD UTN - Frontend (Panel de Control)

Frontend administrativo del Subsistema de Seguridad y Gestion de Accesos del proyecto PALA - Universidad Tecnologica Nacional. Permite autenticarse, registrar usuarios del panel y administrar sistemas, roles, permisos y accesos.

## Tecnologias principales

- Next.js 16
- React 19
- TypeScript
- CSS Modules
- `pnpm`

## Requisitos previos

- Node.js 20 o superior.
- `pnpm` instalado globalmente.
- Backend disponible en `http://localhost:8080`.

## Instalacion y ejecucion local

1. Ubicarse en el directorio del frontend:

```bash
cd subsistemaSeguridadFront
```

2. Instalar dependencias:

```bash
pnpm install
```

3. Ejecutar el entorno de desarrollo:

```bash
pnpm run dev
```

La aplicacion inicia por defecto en `http://localhost:3000`.

4. Build de produccion:

```bash
pnpm run build
```

5. Ejecutar produccion:

```bash
pnpm run start
```

## Flujo de autenticacion

La pantalla principal permite dos acciones:

- `Login`: usa `POST /api/auth/login`.
- `Register`: usa `POST /api/auth/register`.

Ambos flujos envian:

```json
{
  "mailUsuario": "admin@ejemplo.com",
  "passwordUsuario": "123456"
}
```

Cuando la autenticacion o el registro son correctos, el frontend guarda la sesion devuelta por el backend y redirige al dashboard.

## Uso del JWT en el frontend

El frontend trabaja con `Authorization: Bearer <JWT>` para consumir endpoints protegidos. No debe enviar `X-System-Key` en requests originados desde el navegador.

Ejemplo:

```http
GET /api/auth/me HTTP/1.1
Host: localhost:8080
Authorization: Bearer <JWT>
```

La `X-System-Key` queda reservada para integraciones server-to-server contra el subsistema de seguridad.

## Estructura relevante del proyecto

- `src/app/page.tsx`: pantalla principal con cambio entre `login` y `register`.
- `src/app/dashboard/`: vistas del panel administrativo.
- `src/lib/api.ts`: cliente HTTP que adjunta el header `Authorization` cuando existe sesion.
- `src/lib/auth.ts`: almacenamiento local y suscripcion de la sesion autenticada.
