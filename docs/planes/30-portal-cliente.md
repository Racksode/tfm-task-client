# Plan 30 - Portal de cliente

Primer flujo real del rol `CLIENT`: convertir el placeholder de `/portal` en el área de consulta del cliente (CU-11, RF-12).

## Objetivo

Que un usuario `CLIENT` consulte, en solo lectura, la información de **su** cliente marcada como **visible**: proyectos y tareas con `visibleToClient`, horas dedicadas y, sobre todo, los reportes visibles con su resumen para el cliente (`aiSummary`). Cumple RN-02/17/20/21 (solo lo suyo, solo lo visible, sin información interna).

## Contexto

- `/portal` era un placeholder ("en construcción") con comprobación de rol inline.
- El acceso ya existía: login propio, redirección por rol en `/` (`CLIENT` → `/portal`) y `clientId` en la sesión (JWT).
- Los flags `visibleToClient` ya existen en `Project`, `Task` y `Report` desde sus módulos. **Sin migración.**

## Decisiones (cerradas con el usuario)

- **Sin coste (€) en el portal**: tarifas/costes son internos (glosario: "no implica facturación"; RN-17). El cliente ve **horas**, no euros.
- **Doble flag de visibilidad**: una tarea solo aparece si su **proyecto también** es visible (no filtrar la existencia de un proyecto oculto vía sus tareas).
- **Horas agregadas por tarea**, no registros individuales: los `TimeEntry` no tienen flag de visibilidad y sus descripciones son notas internas. Se excluye el cronómetro en curso.
- **Rutas según `docs/11`**: solo `/portal` (vista única con secciones) y `/portal/reports/[id]`. Sin sub-rutas de proyectos/tareas.
- `permissions.ts` **no cambia**: el portal no es sección de negocio; el acceso es por rol vía guard (`can(CLIENT, …)` sigue negando el área interna).

## Alcance (un PR, v1.12.0)

- **`requireClient()`** en `src/lib/auth-guards.ts` (sesión + rol `CLIENT`; otro rol → `/`).
- **`PortalShell`** (`src/components/layout/portal-shell.tsx`): shell ligero sin menú lateral — cabecera con marca + nombre del cliente + `UserMenu` (logout), footer con versión.
- **`/portal`**: saludo; sección **Proyectos** (visibles del cliente, con sus tareas visibles: estado + horas agregadas); sección **Reportes** (visibles: periodo, proyecto, horas, enlace al detalle). Estados vacíos informativos; aviso si el usuario no tiene `clientId`.
- **`/portal/reports/[id]`**: `findFirst` por `id + clientId + visibleToClient` → si no, `notFound()`. Muestra cliente/proyecto, periodo, horas y `aiSummary` (nunca `functionalSummary` ni coste).

## Fuera de alcance / mejora futura

- Dashboard staff (`/dashboard`), siguiente bloque de la hoja de ruta.
- Notificaciones al cliente al publicar un reporte; exportación a PDF.
- Vista de detalle de proyecto/tarea en el portal (la vista única cubre el MVP).

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde; rutas `/portal` y `/portal/reports/[id]` registradas en el build. Prueba manual: usuario `CLIENT` ve solo lo visible de su cliente; acceso a un reporte ajeno u oculto → 404.
