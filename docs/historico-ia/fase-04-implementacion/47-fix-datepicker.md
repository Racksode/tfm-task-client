# Histórico IA - Fix [17] campo de fecha tecleable dd/mm/aaaa

## Prompt enviado

> todo limpio y mergeado, vamos a por el datepicker

## Investigación

Un agente Explore mapeó los inputs de fecha. Hallazgos: los 4 formularios
(times, reports, projects, tasks) usan `<input type="date">` nativo (no hay
librería de calendario). El bug de "teclear a mano" viene de que el input
nativo se comporta distinto por navegador/SO y colapsa a `""` un tecleo
parcial. Además, dos parseadores inconsistentes: local (`T00:00:00`, times/
reports) vs UTC (`new Date(value)`, projects/tasks) → off-by-one latente.

## Decisión (con el usuario, en dos iteraciones)

Confirmó el síntoma (en Chrome vs Safari/Mac se comporta distinto) y eligió
primero **campo de texto tecleable dd/mm/aaaa** sin librería. Tras probarlo lo
**rechazó por UX** (obligaba a teclear separadores, permitía fechas inválidas
sin feedback y no tenía calendario) y pidió un **control datepicker real**,
aceptando dependencia. De paso, unificar el parseo a local y quitar la pérdida
silenciosa.

## Resultado

- **Dependencia `react-day-picker` v10** (trae date-fns; React 19 OK) +
  componentes `ui/popover.tsx` y `ui/calendar.tsx` generados con el CLI de
  shadcn (radix-nova; el Radix `Popover` ya venía en el paquete `radix-ui`).
- **`src/lib/dates.ts`** (nuevo): `parseSpanishDate` (dd/mm/aaaa + yyyy-mm-dd →
  medianoche local; valida fecha real) y `formatSpanishDateInput` (Date →
  dd/mm/aaaa, componentes locales).
- **`src/components/form/date-field.tsx`** (nuevo): `DateField` híbrido —
  input controlado con **máscara** (solo dígitos, barras automáticas),
  **validación en vivo** (`aria-invalid` si la fecha no es real) y **botón
  calendario** (Popover + Calendar, locale es, dropdown mes/año ±10 años;
  elegir día rellena el campo). El servidor sigue siendo la autoridad.
- **4 server actions**: `parseDateOnly`/`parseDate` → `parseSpanishDate`;
  `combineDateParts` (times) recibe el `Date` ya parseado. Mensajes de error
  ahora indican "(usa dd/mm/aaaa)".
- **4 formularios**: `<Input type="date">` → `<DateField>`; `Input` retirado de
  report-form (quedó huérfano).
- **Defaults de edición**: `toDateInput`/`todayInput` → `formatSpanishDateInput`
  en las 4 edit pages y el "hoy" de times (corrige el off-by-one de los que
  usaban `toISOString`).
- **`src/lib/config.ts`**: v1.16.5. Docs: plan 35, este histórico, estado,
  README, backlog ([17] hecho).

Sin migración Prisma (las fechas siguen siendo `Date` en BD).

## Validación

`typecheck`/`lint`/`build` en verde (incl. `TZ=America/Los_Angeles`) +
prueba end-to-end en dev con login real en los 4 formularios.

## PR

`fix: campo de fecha tecleable dd/mm/aaaa en todos los formularios (v1.16.5)`.
