# Histórico IA - Total por proyecto

## Prompt enviado

> Buenas tardes, revisa la doc. de agents.md y vamos a seguir

(Tras cerrar el dashboard, v1.13.0; el "total por proyecto" era el punto 1 de
la hoja de ruta: el detalle de proyecto aún no listaba los tiempos.)

## Plan propuesto

PR pequeño heredero del plan 28 (sin plan nuevo en `docs/planes/`): añadir al
detalle de proyecto una tarjeta "Registros de tiempo" clonando el patrón del
detalle de tarea, con los registros de todas las tareas del proyecto (fecha,
duración, tarea enlazada y coste) y línea final de **total de horas y coste
estimado**. Mismos filtros que en tarea: se excluye el cronómetro en curso y
`INTERNAL` solo ve (y totaliza) sus propios registros; ADMIN+ ven el total
completo. Duda planteada: si el total debía ser global para todo el staff.

## Revisión humana

Aprobado ("adelante") con la visibilidad propuesta para `INTERNAL` (solo sus
registros, coherente con `/times` y el detalle de tarea).

## Resultado

- **`src/app/projects/[id]/page.tsx`**:
  - Nueva consulta `timeEntry.findMany` filtrando por `task.projectId`,
    excluyendo `START_STOP` con `endedAt = null` y limitando a los registros
    propios si el rol no es ADMIN+.
  - Nueva tarjeta **"Registros de tiempo"** (`md:col-span-2`, accent de
    sección) en rejilla de columnas alineadas (`tabular-nums`): fecha
    `dd/mm/yyyy` (enlace a `/times/[id]`), duración `hh:mm` (helpers locales
    de ancho fijo, ajuste pedido en revisión), tarea enlazada (`/tasks/[id]`,
    con `truncate`) y coste a la derecha (`formatCurrency`); fila final con
    total de horas y coste.
- Sin migración, sin cambios en permisos ni componentes nuevos.
- Versión bump a **1.14.0**.

## Pendiente

- PoC de lenguaje natural ("Asistente IA"), Opción C (tarifas por horario) y
  export PDF, según hoja de ruta.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde.
