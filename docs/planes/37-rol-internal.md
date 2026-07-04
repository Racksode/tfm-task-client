# Plan 37 - Redefinir el rol INTERNAL: trabajador que solo reporta tiempos

Afinado del rol INTERNAL tras la decisión de costes [13]/plan 36. Ver también [ADR 0011](../adr/0011-rol-internal-registro-tiempos.md).

## Decisión (del usuario)

INTERNAL = trabajador que **solo reporta sus tiempos**. Matriz nueva: Dashboard (view, recortado) + Tiempos (view/create/update propios). **Sin acceso** a clientes, proyectos, tareas, reportes ni asistente IA. Sin usuarios/config/tarifas/importes (ya era así).

Dudas resueltas: no crea clientes ni proyectos (ni los ve); no crea tareas (evita duplicados) — las elige del selector al reportar; sí crea/edita sus tiempos; no ve reportes ni asistente.

## Alcance (un PR, v1.18.0)

- **`src/lib/permissions.ts`**: rama INTERNAL de `can()` reducida a dashboard(view) + times(view/create/update); resto false. Se elimina `BUSINESS_SECTIONS` (sin uso).
- **`src/lib/auth-guards.ts`**: nuevo `requireStaffView(section)` (requireStaff + `can(view)` → redirect /dashboard). Aplicado en los listados y detalles de **clients, projects, tasks, reports** (8 páginas; antes solo `requireStaff()` → accesibles por URL). Las new/edit ya se bloquean por `can(create/update)`; el asistente ya tenía guard de view.
- **`src/app/dashboard/page.tsx`**: recorte para quien no ve proyectos/tareas/reportes — KPIs de proyectos/tareas sin enlace, card "Reportes recientes" oculta, card "Tareas en progreso" sin enlaces, y el CTA del cronómetro apunta a `/times/new` (registro manual) porque el start/stop vive en el detalle de tarea.
- **`src/app/times/[id]/page.tsx`**: los enlaces "Tarea" (→/tasks) y "Usuario" (→/users) pasan a texto plano cuando el rol no ve esa sección.

## Añadidos en el mismo PR (a petición del usuario)

1. **Cronómetro para INTERNAL sin acceso a tareas**: control en `/times` (`start-timer.tsx`) para elegir proyecto→tarea e iniciar el cronómetro (server action `startTimer`, ya existente); se detiene desde el indicador global de la barra (ya global). Útil también como atajo para ADMIN+.
2. **Dashboard "Tareas en progreso" filtrado**: ADMIN+ ve todas; INTERNAL solo las suyas (responsable **o** con tiempo imputado). Las filas enlazan al detalle de la tarea. Para que ese enlace funcione, INTERNAL gana **lectura del detalle de SUS tareas** (`/tasks/[id]` con guard de propiedad tipo `/times/[id]`); sigue sin acceso al catálogo `/tasks` ni a tareas ajenas, ni a crear/editar. Enlaces a tarea/usuario/proyecto en `/tasks/[id]` y `/times/[id]` en texto plano cuando el rol no puede ver esa sección.

## Fuera de alcance
- Sin migración Prisma. Portal/CLIENT, ADMIN/SUPERADMIN sin cambios. Las server actions ya refuerzan `can()`.

## Validación
`typecheck`/`lint`/`build` en verde. Prueba con login real de INTERNAL (menú = Dashboard + Tiempos; URLs de clients/projects/tasks/reports/assistant redirigen a /dashboard; registra y edita su tiempo; dashboard sin enlaces muertos) y ADMIN (todo intacto).
