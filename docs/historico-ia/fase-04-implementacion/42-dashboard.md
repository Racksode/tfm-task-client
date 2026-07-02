# Histórico IA - Dashboard

## Prompt enviado

> mergeado y limpio, a por el dashboard

(Tras cerrar el portal de cliente, v1.12.0; el dashboard era el punto 1 restante
de la hoja de ruta.)

## Plan propuesto

Plan `docs/planes/31-dashboard.md`. El agente detectó al explorar que los
"dashboards estadísticos" están clasificados como **aplazables** en los RF, y
propuso un panel operativo contenido: 4 KPIs del mes, cronómetro en curso,
reportes recientes y tareas en progreso — sin gráficas, filtros ni librerías
nuevas. Una duda planteada: si el coste (€) del mes debía ser visible para todo
el staff o solo ADMIN+.

## Revisión humana

Aprobado ("adelante") con coste visible para todo el staff (coherente con
reportes y tiempos, donde `INTERNAL` ya ve importes agregados).

## Resultado

- **`src/app/dashboard/page.tsx`**: página real dentro de `AppShell`.
  - 4 tarjetas KPI (componente local `KpiCard` con icono y enlace a sección):
    horas y coste estimado del **mes en curso** (`timeEntry.aggregate` con
    `workDate >= inicio de mes`, excluyendo el cronómetro en curso — mismo
    criterio que reportes), proyectos `ACTIVE` y tareas abiertas
    (`PENDING`+`IN_PROGRESS`).
  - Tarjeta **cronómetro en curso** del usuario (reutiliza `getActiveTimer`).
  - **Reportes recientes** (últimos 5 por `createdAt`) y **tareas en progreso**
    (hasta 5 por `updatedAt`), ambos con enlace al detalle y estado vacío.
- Sin migración, sin cambios en permisos, sin componentes/librerías nuevos.
- `docs/11` (ruta y §5.3) → Implementado. Versión bump a **1.13.0**.

## Pendiente

- Total por proyecto (PR pequeño), PoC de lenguaje natural, Opción C (tarifas
  por horario) y export PDF, según hoja de ruta.
- Dashboard estadístico (gráficas/filtros) aplazado por RF; pulido estético del
  portal anotado en el backlog.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde.
