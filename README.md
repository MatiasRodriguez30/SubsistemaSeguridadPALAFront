# Subsistema de Seguridad PALA - Frontend

Frontend administrativo del Subsistema de Seguridad PALA. Permite iniciar sesion, registrar usuarios del panel, verificar correo, recuperar contrasena y administrar sistemas, roles, permisos y usuarios por sistema.

## Tecnologias

- Next.js 16
- React 19
- TypeScript
- CSS Modules
- Vercel para deploy

## Como funciona

El frontend consume el backend mediante rutas `/api/...`. En desarrollo esas rutas apuntan a `http://localhost:8080`; en produccion apuntan al backend publicado en Render.

La variable que controla esto es:

```properties
BACKEND_API_URL=http://localhost:8080
```

En Vercel debe cambiarse por:

```properties
BACKEND_API_URL=https://tu-backend-en-render.onrender.com
```

## Autenticacion

El registro no inicia sesion directamente. Primero crea el usuario y solicita verificacion por correo. Luego el usuario carga el codigo recibido y recien ahi el backend devuelve el JWT.

Flujos disponibles:

- Login
- Registro con verificacion por correo
- Reenvio de codigo
- Recuperacion de contrasena
- Cambio de tema claro/oscuro

## Variables de entorno

Archivo local:

```text
.env
```

Plantilla versionable:

```text
.env.example
```

## Ejecucion local

```powershell
cd D:\PALASeminario\subsistemaSeguridadFront
npm install
npm run dev
```

URL local:

```text
http://localhost:3000
```

## Build

```powershell
npm run build
```

## Deploy en Vercel

1. Crear proyecto en Vercel conectado a este repositorio.
2. Configurar `BACKEND_API_URL` con la URL publica de Render.
3. Deployar.

El backend debe tener CORS/proxy disponible mediante las rutas configuradas en Next.
