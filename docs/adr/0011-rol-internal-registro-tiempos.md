# ADR 0011 - El rol INTERNAL se restringe a registrar tiempos

## Estado

Aceptada. **Supersede parcialmente a [ADR 0010](0010-roles-y-permisos.md)** (el alcance de `INTERNAL`).

## Contexto

ADR 0010 definió `INTERNAL` como "CRUD de negocio (clientes, proyectos, tareas, tiempos, reportes)". Al afinar el producto (y tras restringir los importes € a ADMIN+ en la decisión [13]/plan 36), el usuario concreta el rol: `INTERNAL` es un **trabajador de la empresa que reporta su trabajo**, no un gestor. No debe ver la cartera de clientes/proyectos, ni gestionar tareas, ni acceder a reportes (que muestran costes, precios e información orientada al cliente) ni al asistente IA.

Motivos: separación de responsabilidades (un trabajador no gestiona el negocio), evitar tareas duplicadas creadas por varios trabajadores, y coherencia con que los importes ya son solo de ADMIN+.

## Decisión

Se redefine la matriz de `INTERNAL` en `can()` (`src/lib/permissions.ts`):

- **Dashboard**: `view` (versión recortada — sin la tarjeta de reportes; los KPIs de proyectos/tareas se muestran sin enlace).
- **Tiempos**: `view / create / update` de **sus propios** registros (su función). Reporta por el **formulario manual** (`/times/new`) y por **cronómetro**: en `/times` hay un control para elegir proyecto→tarea e iniciarlo, y se detiene desde el indicador global de la barra superior (no necesita el detalle de tarea para ello).
- **Tareas**: sin acceso al **catálogo** (`/tasks`), pero **lectura (solo lectura) del detalle de las tareas que le tocan** — donde es responsable o donde ha imputado tiempo (`/tasks/[id]` con guard de propiedad, como `/times/[id]`). No crea ni edita tareas.
- **Clientes, Proyectos, Reportes, Asistente IA**: **sin acceso** (fuera del menú y bloqueado por URL).
- **Usuarios, Configuración, Tarifas, importes €**: sin acceso (sin cambio; ver `canViewCosts`, ADR/plan 36).

`ADMIN`/`SUPERADMIN` y `CLIENT` no cambian.

Implementación: además de la matriz de `can()`, se añade el guard `requireStaffView(section)` en los listados y detalles de clients/projects/tasks/reports (antes solo tenían `requireStaff()`, accesibles por URL). Las `new`/`edit` ya estaban protegidas por `can(create/update)`, y las server actions revalidan `can()` (defensa en profundidad).

## Consecuencias

- Un `INTERNAL` solo ve **Dashboard + Tiempos** en el menú. Registra su tiempo (manual o cronómetro) eligiendo la tarea existente; no crea tareas (evita duplicados) ni ve costes.
- Puede abrir el **detalle de las tareas que le tocan** (solo lectura) desde el dashboard o el detalle de tiempo, pero no navegar el catálogo de tareas ni ver tareas ajenas.
- El **dashboard "Tareas en progreso"** se filtra a las suyas para INTERNAL (responsable o con tiempo); ADMIN+ ve todas.
- Contradice el alcance de INTERNAL de ADR 0010; este ADR lo supersede en ese punto. El resto de 0010 (jerarquía, ADMIN/SUPERADMIN/CLIENT) sigue vigente.
