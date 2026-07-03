# Plan 33 - Rediseño visual "Panel administrativo 1A"

Aplicar a la app el diseño elegido en Claude Design (proyecto "Dashboard administrativo unificado", opción **1A "Clásico refinado"**): sidebar navy + acento teal, tipografía Plus Jakarta Sans, topbar sticky con título de página y dashboard renovado.

## Objetivo

Unificar la identidad visual del área staff con el mockup aprobado, sin cambiar funcionalidad: mismo modelo de permisos, mismas rutas y mismos datos. Dos frentes: el **AppShell global** (heredado por todas las pantallas staff) y la página **/dashboard** completa.

## Decisiones (cerradas con el usuario)

- **Variante 1A** con sidebar navy (`#0E1D33`) y acento teal (`#0D9488`, que ya era el `--primary` de la app). Las opciones 1B (minimalista) y 1C (moderno) quedan descartadas.
- **Alcance**: rediseño 1A **a fondo en todas las páginas**. AppShell global (sidebar con tarjeta de usuario al pie + topbar sticky) y dashboard; además, el **título y las acciones de cada página** (antes en `PageHeader` dentro del contenido) se mueven al **topbar del shell** vía props `title`/`subtitle`/`actions`, quedando exactamente un `h1` por página. Se unifican cards (`rounded-2xl`) y cabeceras de tabla (uppercase 11px). El **portal de cliente y el login** también se rediseñan al lenguaje 1A. Se elimina el componente `PageHeader` (sin usos tras la migración).
- **Gráfica "Horas registradas (8 semanas)"**: se incluye **con CSS puro** (sin librería de charts) y datos reales vía Prisma. Es una excepción consciente al aplazamiento del dashboard estadístico de los RF, acotada a una sola vista semanal sin filtros.
- **Tipografía**: Plus Jakarta Sans vía `next/font/google` (sustituye a Geist, self-hosted, sin CDN). Iconos siguen en lucide-react (mapeo de los Material Symbols del mockup).
- Elementos del mockup **sin backend se omiten**: buscador y campana de notificaciones del topbar y el toggle Semana/Mes de la gráfica → líneas futuras.

## Alcance (un PR, v1.16.0)

- `src/app/layout.tsx`: fuente Plus Jakarta Sans.
- `src/app/globals.css`: tokens Tailwind v4 al diseño (`--sidebar`, `--background`, `--border`, `--foreground`, `--muted-foreground`; `.dark` alineado en `--primary`/`--sidebar*` por coherencia, sin toggle).
- `src/components/layout/`: `app-shell.tsx` (sidebar sticky navy + topbar sticky con props opcionales `title`/`subtitle` y acción de cronómetro), `nav.tsx` (bloques con rótulo "Administración", ítem activo con barra teal), nuevo `sidebar-user.tsx` (tarjeta de usuario con dropdown y logout; `user-menu.tsx` intacto porque lo usa el portal).
- `src/app/dashboard/`: `page.tsx` (KPIs con **tendencia vs. mes anterior**, fila gráfica+cronómetro, tablas restyladas con "Ver todos"), nuevos `queries.ts` (`getWeeklyHours`, semanas ISO en UTC, mismo filtro de exclusión del cronómetro en curso) y `weekly-hours-chart.tsx` (barras CSS, Server Component).

## Segunda fase (mismo PR): rediseño a fondo

- **AppShell** gana prop `actions?: ReactNode` (topbar: título a la izquierda con `truncate`, acciones + separador + cronómetro a la derecha, `flex-wrap` en móvil).
- **29 páginas staff** migran `title`/`actions` del `PageHeader` al `AppShell`; se borra `src/components/layout/page-header.tsx`.
- **Estilo global**: `ui/card.tsx` a `rounded-2xl`; `ui/table.tsx` cabeceras uppercase 11px bold; limpieza de `rounded-2xl` redundante en el dashboard.
- **Normalizaciones**: gate `can(create, "users")` en el listado de usuarios; accent extraído a variable en `users/[id]`.
- **Portal**: `PortalShell` con topbar sticky 1A (marca navy + título de página); las 2 páginas del portal pasan su encabezado a props del shell.
- **Login**: bloque de marca teal "TC" + "TFM Task Client" sobre la tarjeta; lógica intacta.

## Fuera de alcance / mejora futura

- Buscador global y notificaciones del topbar.
- Toggle Semana/Mes de la gráfica y cualquier otro filtro del dashboard estadístico.
- Tendencia en los KPIs de proyectos/tareas (no hay histórico de counts).
- Migración del `PageHeader` de cada página al topbar del shell (se hizo solo en dashboard).
- Toggle de modo oscuro.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde. Prueba manual: navegación con rol admin y no admin (rótulo "Administración" filtrado), cronómetro end-to-end (botón del topbar ↔ indicador activo ↔ card del dashboard), KPIs cotejados con `/times`, gráfica con registros en semanas distintas, regresión visual del resto de secciones y del portal.
