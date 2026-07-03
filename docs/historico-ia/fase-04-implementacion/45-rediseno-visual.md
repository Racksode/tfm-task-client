# Histórico IA - Rediseño visual "Panel administrativo 1A"

## Prompt enviado

> hazme un plan para aplicar el diseño

(Tras conectar el MCP de Claude Design y revisar el proyecto "Dashboard
administrativo unificado", con tres opciones de panel: 1A clásico refinado,
1B minimalista y 1C moderno.)

## Plan propuesto

Plan `docs/planes/33-rediseno-visual.md`. Aplicar la opción **1A** (sidebar
navy + teal, Plus Jakarta Sans, topbar sticky) en dos frentes: AppShell global
heredado por todas las pantallas staff y página `/dashboard` completa (KPIs
con tendencia vs. mes anterior, gráfica CSS de 8 semanas ISO, card de
cronómetro y tablas restyladas). Tokens Tailwind v4 en `globals.css` en lugar
de colores hardcodeados; iconos en lucide; portal de cliente intacto.

## Revisión humana

Decisiones cerradas con el usuario antes del plan: variante 1A navy, alcance
shell global + dashboard, gráfica con datos reales en CSS puro (excepción
consciente al aplazamiento del dashboard estadístico por RF) y adopción de
Plus Jakarta Sans manteniendo lucide. Plan aprobado sin cambios.

## Resultado

- **`src/app/layout.tsx`**: `Plus_Jakarta_Sans` vía `next/font/google`
  (sustituye a Geist; misma variable `--font-sans`).
- **`src/app/globals.css`**: tokens al diseño — `--sidebar` navy `#0E1D33`,
  `--background` `#f6f8fa`, `--border` `#e8edf3`, `--foreground` slate-900,
  `--muted-foreground` slate-500, `--sidebar-border` blanco 8%. `--primary`
  ya era el teal `#0D9488` del mockup (sin cambio). `.dark` alineado solo en
  `--primary`/`--ring`/`--sidebar*` (no hay toggle).
- **`src/components/layout/app-shell.tsx`**: sidebar `md:w-[262px]` sticky
  (`md:h-svh`) con logo teal y tarjeta de usuario al pie; topbar
  `sticky top-0 backdrop-blur` con props opcionales `title`/`subtitle`
  (retrocompatible: ninguna otra página cambia) y, a la derecha, el indicador
  del cronómetro activo o un botón teal "Iniciar cronómetro" → `/tasks`.
  `UserMenu` sale del header.
- **`src/components/layout/nav.tsx`**: bloques `{label?, items}` con rótulo
  "Administración" (solo si el bloque sobrevive al filtro `can()`); ítem
  activo `bg-sidebar-primary/20` + barra teal + icono `text-teal-300`;
  inactivos al 60% con hover blanco suave. `aria-current` conservado.
- **`src/components/layout/sidebar-user.tsx`** (nuevo): tarjeta avatar +
  nombre + rol en español con `DropdownMenu` y logout. `user-menu.tsx`
  intacto (lo usa el portal).
- **`src/app/dashboard/queries.ts`** (nuevo): `getWeeklyHours` — 8 semanas
  ISO calculadas en UTC, `findMany` + agrupación en JS, mismo filtro de
  exclusión del cronómetro en curso que los KPIs; huecos a 0.
- **`src/app/dashboard/weekly-hours-chart.tsx`** (nuevo): barras CSS puro en
  Server Component (semana actual `bg-primary`, resto `bg-primary/20`),
  `role="img"` con resumen accesible; sin librería de charts.
- **`src/app/dashboard/page.tsx`**: título/subtítulo al topbar (fuera
  `PageHeader`), KPIs estilo 1A con badge de **tendencia vs. mes anterior**
  (query `aggregate` añadida; badge oculto sin base de comparación), fila
  gráfica+cronómetro `1.7fr/1fr` (card de cronómetro con estado vacío/activo),
  tablas en cards `rounded-2xl` con "Ver todos".
- Omitido conscientemente (líneas futuras): buscador, campana de
  notificaciones, toggle Semana/Mes, tendencia en KPIs de counts, migración
  de `PageHeader` al topbar en el resto de páginas, dark toggle.

## Validación

`typecheck`, `lint` y `build` en verde. Prueba manual sobre la app en dev
(dashboard, navegación por secciones con ambos roles, cronómetro, portal).

## Ampliación: rediseño a fondo (mismo PR)

Tras la primera fase, el usuario pidió "aplicar el diseño a fondo en todas las
páginas". Decisiones: mismo PR (v1.16.0, sin commitear aún) y rediseñar también
portal y login (no solo herencia).

- **`app-shell.tsx`**: prop `actions?: ReactNode`. Topbar con título `truncate`
  a la izquierda, y a la derecha `actions` + separador vertical + cronómetro,
  con `flex-wrap` para móvil.
- **29 páginas staff** (clients, projects, tasks, times, rates, reports, users,
  assistant): `title`/`actions` migrados del `PageHeader` al `AppShell`; el
  `PageHeader` y su import se eliminan de cada página. Migración mecánica idéntica
  al patrón validado primero en clients (módulo piloto verificado en dev antes de
  extender). `reports/[id]` conserva sus `<form action>` de server actions en el
  topbar sin cambios.
- **Estilo global**: `ui/card.tsx` → `rounded-2xl`; `ui/table.tsx` → cabeceras
  `uppercase text-[11px] font-bold tracking-wider text-muted-foreground`;
  limpieza de `rounded-2xl` redundante en `dashboard/page.tsx`.
- **Normalizaciones**: `users/page.tsx` gatea "Nuevo usuario" con
  `can(role, "create", "users")` (antes sin gate); `users/[id]/page.tsx` extrae
  el accent a variable como el resto de detalles.
- **Portal** (`portal-shell.tsx` + 2 páginas): topbar sticky 1A (cabecera de
  marca navy + título de página vía props del shell), manteniendo el shell sin
  sidebar. **Login**: bloque de marca teal "TC" + "TFM Task Client" sobre la
  tarjeta; server action y errores intactos.
- **Eliminado**: `src/components/layout/page-header.tsx` (0 importadores).

## PR

`feat: rediseño visual 1A a fondo — shell, dashboard, todas las páginas, portal y login (v1.16.0)`.
