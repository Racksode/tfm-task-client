# Plan 31 - Dashboard

Panel de inicio del staff: convertir el placeholder de `/dashboard` en un resumen operativo.

## Objetivo

Que el staff aterrice tras el login en un panel útil: KPIs del mes en curso, su cronómetro activo, los reportes recientes y las tareas en progreso, con enlaces a las secciones. Todo con datos y componentes ya existentes.

## Contexto y alcance contenido

- `docs/01-requisitos-funcionales.md` clasifica los **dashboards estadísticos** como "Recomendable pero aplazable" (y excluye los financieros avanzados). Este panel se limita a lo operativo: **sin gráficas, sin filtros de periodo, sin librerías nuevas**. El dashboard estadístico queda como mejora futura.
- `docs/11` §5.3 pedía "accesos rápidos, resúmenes" como contenido futuro del panel.
- **Sin migración** y sin cambios en `permissions.ts` (la sección `dashboard` ya da `view` a todo el staff).

## Decisiones (cerradas con el usuario)

- **Coste (€) del mes visible para todo el staff**: coherente con lo actual — `INTERNAL` ya ve horas/coste agregados en reportes y listados de tiempos (las tarifas siguen siendo ADMIN+).
- KPIs del **mes en curso fijo** (sin selector): el criterio de agregación es el mismo que en reportes (excluye el cronómetro en curso).

## Alcance (un PR, v1.13.0)

- **4 KPIs**: horas del mes, coste estimado del mes, proyectos activos, tareas abiertas (`PENDING`+`IN_PROGRESS`); cada tarjeta enlaza a su sección.
- **Cronómetro en curso** del usuario (reutiliza `getActiveTimer`), con enlace a la tarea.
- **Reportes recientes** (últimos 5: cliente, periodo, horas, estado, enlace).
- **Tareas en progreso** (hasta 5: título, proyecto, responsable, enlace).
- Estados vacíos informativos en cada bloque.

## Fuera de alcance / mejora futura

- Dashboard estadístico (gráficas, filtros por periodo/cliente/proyecto, productividad/rentabilidad) — aplazado por RF.
- Personalización por usuario ("mis tareas", widgets configurables).

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde. Prueba manual: KPIs cuadran con los listados; el cronómetro en curso aparece/desaparece al iniciar/parar.
