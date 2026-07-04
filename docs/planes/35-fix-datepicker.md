# Plan 35 - Fix [17]: datepicker dd/mm/aaaa con máscara y calendario

Bug [17] del backlog: al teclear la fecha a mano (en vez de usar el selector) da error / no la registra. Saneamiento para cerrar el MVP.

## Objetivo

Los 4 formularios con fecha usaban `<input type="date">` nativo, que se comporta de forma distinta según navegador/SO (en Chrome de una forma, en Safari usa el datepicker del sistema de Mac) y falla al teclear: un tecleo parcial colapsa el valor a `""`. En Tiempos/Reportes (fecha obligatoria) salta "campo obligatorio"; en Proyectos/Tareas (opcional) se guardaba **sin fecha en silencio**. Además había un bug latente de zona horaria (proyectos/tareas parseaban en UTC, tiempos/reportes en local → posible desfase de un día).

Decisión final del usuario (tras descartar por UX una primera iteración de campo de texto plano): **control datepicker completo** — campo con **máscara dd/mm/aaaa** (las barras se insertan solas), **validación en vivo** (fecha imposible → borde de error) y **calendario desplegable** (patrón shadcn: Popover + react-day-picker, locale es, dropdown de mes/año). Se acepta la dependencia `react-day-picker`. Se unifica el parseo a **medianoche local** y se elimina la pérdida silenciosa.

## Alcance (un PR, v1.16.5)

- **Dependencia**: `react-day-picker` v10 (trae `date-fns`; compatible React 19). Componentes `src/components/ui/popover.tsx` y `src/components/ui/calendar.tsx` generados con el CLI de shadcn (estilo radix-nova; Radix `Popover` ya venía en el paquete unificado `radix-ui`).
- **`src/lib/dates.ts`** (nuevo): `parseSpanishDate(value)` (acepta dd/mm/aaaa y, por back-compat, yyyy-mm-dd → `Date` a medianoche local; `""`→null; valida fecha real, rechaza 31/02) y `formatSpanishDateInput(date)` (`Date`→dd/mm/aaaa con getters locales, nunca `toISOString`). Sustituye (dedupe) los 4 parseadores previos (`parseDateOnly` local ×2 y `parseDate` UTC ×2).
- **`src/components/form/date-field.tsx`** (nuevo, client): `DateField` híbrido — input controlado con máscara (solo dígitos, barras automáticas, `maxLength=10`), `aria-invalid` en vivo vía `parseSpanishDate`, y botón calendario que abre el `Calendar` en un `Popover` (elegir día rellena el campo y cierra; si hay fecha válida tecleada, el calendario abre en su mes). El input visible es el campo del formulario (`name` → string dd/mm/aaaa); la validación autoritativa es el servidor. Compatible con el reset por `key={nonce}`.
- **4 formularios** (times, reports, projects, tasks): `<Input type="date">` → `<DateField>`. **4 server actions**: `parseSpanishDate` en lugar de los parseadores locales; `combineDateParts` (times) pasa a recibir el `Date` ya parseado. Proyectos/tareas: texto no parseable → error (no null); `""`→null legítimo.
- **Defaults de edición**: `toDateInput`/`todayInput` → `formatSpanishDateInput` (dd/mm/aaaa, componentes locales) en las 4 edit pages y el "hoy" de times. Corrige de paso el off-by-one de los que usaban `toISOString`.
- Bump `APP_VERSION` → 1.16.5. Docs: este plan, histórico 47, estado-proyecto, README, backlog ([17] hecho).

## Fuera de alcance
- Rangos de fecha en un solo control (el periodo de reportes sigue siendo dos campos). Sin migración Prisma.

## Validación
`typecheck`/`lint`/`build` en verde, también con `TZ=America/Los_Angeles` (offset negativo) para confirmar que el día guardado == el tecleado. Prueba end-to-end en los 4 formularios (alta y edición): teclear `04072026` → se enmascara a `04/07/2026`; `31/02/2026` → borde de error y rechazo del servidor; calendario → elegir día rellena el campo; vacío → obligatoriedad en times/reports, null en projects/tasks; times intervalo; reports `periodEnd<periodStart`.
