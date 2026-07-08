# Despliegue

## Entorno de demo (Vercel + Supabase)

Para presentar el TFM se publica un entorno de **demo temporal** con Vercel (aplicación Next.js) y Supabase (PostgreSQL gestionado). No es la infraestructura de producción definitiva del futuro SaaS: esa se decidirá más adelante, cuando el proyecto esté acabado, sobre el nuevo servidor de producción que sustituirá al VPS actual de Arsys. Contexto y motivos en [docs/notas/29-explicacion-despliegue-demo-vercel-supabase.md](notas/29-explicacion-despliegue-demo-vercel-supabase.md).

No requiere cambios de código: `src/lib/prisma.ts` usa `@prisma/adapter-pg` sobre `DATABASE_URL` (compatible con el *connection pooler* de Supabase) y NextAuth confía en el host automáticamente cuando detecta la variable `VERCEL`.

### 1. Crear el proyecto en Supabase

Crear un proyecto en Supabase y anotar las dos cadenas de conexión que ofrece:

- **Conexión directa** (puerto `5432`): solo para ejecutar migraciones.
- **Conexión con pooler / transaction mode** (puerto `6543`): la que usará la aplicación en producción.

### 2. Aplicar las migraciones existentes

En local, con `DATABASE_URL` apuntando **temporalmente** a la conexión directa de Supabase (no commitear ese valor en `.env`):

```bash
npx prisma migrate deploy
```

Esto aplica las migraciones ya existentes en `prisma/migrations/` sin generar ninguna nueva. No usar `prisma migrate dev` contra una base remota.

Verificación:

```bash
npx prisma migrate status
```

Debe indicar que el esquema está al día.

### 3. Crear el primer usuario

Con las variables `BOOTSTRAP_USER_EMAIL` / `BOOTSTRAP_USER_PASSWORD` / `BOOTSTRAP_USER_NAME` y `DATABASE_URL` siguiendo apuntando a Supabase:

```bash
npm run bootstrap:first-user
```

### 4. Crear el proyecto en Vercel

Conectar el repositorio de GitHub (rama `main`) desde el panel de Vercel. Next.js se detecta automáticamente.

Variables de entorno a configurar en Vercel:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | Cadena de conexión **con pooler** (`:6543`) de Supabase. |
| `AUTH_SECRET` | Un secreto **nuevo**, distinto del usado en local (`npx auth secret` u `openssl rand -base64 32`). |
| `ANTHROPIC_API_KEY` | Opcional. Si se deja sin definir, los resúmenes de IA funcionan en modo simulado (sin coste). Si se activa en una demo pública, cualquier visitante con acceso podría generar llamadas reales: valorar el riesgo antes de activarla. |
| `AI_MODEL` | Opcional, solo si se define `ANTHROPIC_API_KEY`. |
| `APP_VERSION` | Opcional, para forzar la versión mostrada en el footer. |

Las variables `BOOTSTRAP_USER_*` no hacen falta en Vercel: el usuario inicial ya se creó en el paso 3 directamente contra la base de datos.

### 5. Desplegar y verificar

Vercel despliega automáticamente al hacer push/merge a `main` (o manualmente desde el dashboard). Tras el despliegue, comprobar:

- Login con el usuario creado en el paso 3.
- Navegación por un módulo de negocio (p. ej. `/clients`).
- Dashboard (`/dashboard`).

### Riesgos conocidos de este entorno

- El plan gratuito de Supabase puede pausar el proyecto tras inactividad prolongada; conviene comprobar que está activo antes de una presentación.
- Es un entorno temporal: se sustituirá por el despliegue en el servidor de producción real como tarea aparte, cuando exista esa infraestructura definitiva.

## Despliegue de producción (futuro)

Pendiente de definir cuando el proyecto esté acabado y se disponga del servidor de producción definitivo. No forma parte del alcance actual del TFM.
