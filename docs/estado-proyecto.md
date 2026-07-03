# Estado del proyecto y handoff

> **Documento vivo.** Punto único para retomar el trabajo desde cualquier equipo.
> Se actualiza al cerrar cada sesión/PR (ver checklist al final).
> Última actualización: 2026-07-03 (o) — total por proyecto y Asistente IA.

## Cómo ponerse al día (equipo nuevo o nueva sesión)

1. `git pull`.
2. Lee **este documento** y el bloque "Estado actual" del `README.md`.
3. Para más detalle:
   - `docs/planes/22-roadmap-estructura-ui-permisos.md` — roadmap.
   - `docs/historico-ia/fase-04-implementacion/` — log de ejecución PR a PR.
   - `docs/adr/` — decisiones técnicas y su porqué.

> Nota: la "memoria" del asistente es local a cada equipo y **no** se sincroniza. La fuente de verdad compartida es el repo (este doc, README, planes, histórico, ADRs).

## Estado actual

- Versión: **1.15.0**.
- Documentación funcional/UX cerrada (`docs/10`–`docs/14`).
- Base técnica: Next.js (App Router) + TypeScript + Prisma + PostgreSQL + Auth.js. UI con Tailwind + shadcn.
- Acceso: login propio (`/login`), redirección por rol en `/`, `requireSession`/`requireStaff`/`requireAdmin` (`src/lib/auth-guards.ts`).
- Módulo **Usuarios completo y pulido** (`/users`, `/users/[id]`, `/users/new`, `/users/[id]/edit`): listado con acciones por icono + doble-clic, detalle con pastillas, alta/edición con `useActionState` + flash, borrado con `AlertDialog` sin cascada, permisos.
- Módulo **Client implementado** (`/clients`, `/clients/[id]`, `/clients/new`, `/clients/[id]/edit`): primer módulo de negocio, clonado de `users`. Permisos de sección de negocio con `can()` (`INTERNAL` opera, `ADMIN+` borra), auditoría `createdBy/updatedBy`, detalle con sub-listados 1→N (proyectos —ya enlazables— y usuarios vinculados).
- Módulo **Project implementado** (`/projects`, `/projects/[id]`, `/projects/new`, `/projects/[id]/edit`): segundo módulo de negocio. Relación con `Client` (selector obligatorio), estado de 4 valores (`ACTIVE/PAUSED/COMPLETED/CANCELLED`), fechas, `visibleToClient`, tarifa y auditoría. Detalle con sub-listado 1→N de tareas (ya enlazables) y **registros de tiempo del proyecto** (v1.14.0): tarjeta con los tiempos de todas sus tareas (fecha, duración, tarea enlazada, coste) y total de horas y coste estimado — mismos filtros que el detalle de tarea (excluye el cronómetro en curso; `INTERNAL` solo ve y totaliza los suyos, ADMIN+ el total completo).
- Módulo **Task implementado** (`/tasks`, `/tasks/[id]`, `/tasks/new`, `/tasks/[id]/edit`): tercer módulo de negocio. Relación con `Project` (selector plano "Proyecto — Cliente") y `responsible` (usuario staff, opcional); `status` (5 valores) y `priority` (3), fechas, `visibleToClient` y auditoría. Detalle con sub-listado 1→N de registros de tiempo (ya enlazados a `/times`).
- Módulo **Tiempos implementado** (`/times`, `/times/[id]`, `/times/new`, `/times/[id]/edit`): cuarto módulo de negocio. Registro **manual** (tiempo "por duración" o "por inicio y fin", con campos numéricos HH/MM) y **cronómetro start/stop** (`type` `MANUAL`/`START_STOP`); selector en cascada proyecto→tarea; `INTERNAL` ve/edita solo sus registros, `ADMIN+` todos. Indicador global del cronómetro en curso en la cabecera. **Coste calculado (PR2)**: selección de tarifa por registro (defecto = la **predeterminada** `isDefault` del nivel más específico de la jerarquía proyecto→cliente→sistema; si ningún nivel la tiene, no se preselecciona ninguna), snapshot de `appliedHourlyRate`/`estimatedCost` y `rateId` (`onDelete: SetNull`); el cronómetro aplica la tarifa por defecto al detenerse. Coste mostrado en el listado (con total), el detalle y el total por tarea.
- Módulo **Tarifas implementado** (`/rates`, solo `ADMIN+`): gestión del modelo `Rate` (ámbito `SYSTEM`/`CLIENT`/`PROJECT`, importe €/h, estado activa/inactiva, marca **predeterminada** `isDefault` —una por ámbito/propietario—). Es la **única fuente de tarifas**; se eliminó `baseRate` de `Client`/`Project`.
- Módulo **Reportes implementado** (`/reports`, sección de negocio `INTERNAL+`): sexto módulo. Alta por **cliente** (+ proyecto opcional, en cascada) y **periodo**; al guardar/recalcular **agrega y congela** horas (`totalHours`) y coste (`estimatedCost`) de los `TimeEntry` del ámbito cuyo `workDate` cae en el periodo (excluye el cronómetro en curso). `functionalSummary` interno, flujo `DRAFT`→`GENERATED`→`REVIEWED` (acciones revisar/reabrir, con revisor) y `visibleToClient`. **Resumen para el cliente con IA (PR2)**: acción "Generar/Regenerar resumen" → `aiSummary` + estado `GENERATED` + traza `AiUsage` (regenerar un reporte ya `REVIEWED` descarta la revisión previa —`reviewedAt`/`reviewerId` a `null`— para no mostrar un revisor obsoleto; y si los tiempos del periodo han cambiado desde el último cálculo la generación se **bloquea** y pide recalcular primero —no se re-congela en silencio—, detectando tanto un cambio de **totales** como de **contenido con totales iguales** (cualquier registro del ámbito —o su **tarea**, p. ej. movida de proyecto o renombrada— modificado tras `snapshotAt`, sello del último cálculo), v1.11.4); integración **enchufable** (`src/lib/ai.ts`): con `ANTHROPIC_API_KEY` llama a la API de Claude (modelo `AI_MODEL`, por defecto Haiku 4.5), sin ella genera un resumen **simulado** por plantilla. Borrado bloqueado si tiene `AiUsage`. La detección de contenido añadió `Report.snapshotAt` (migración `add_report_snapshot_at`).
- Módulo **Portal de cliente implementado** (`/portal`, rol `CLIENT`, guard `requireClient`): séptimo bloque. Vista única de **solo lectura** con los proyectos `visibleToClient` del cliente y sus tareas `visibleToClient` (estado + **horas agregadas** por tarea, excluyendo el cronómetro en curso), y los **reportes** `visibleToClient` (periodo, horas y `aiSummary` en `/portal/reports/[id]`; acceso ajeno u oculto → 404). **Sin coste (€) ni notas internas** (RN-17): el cliente ve horas, no euros. Shell propio ligero (`PortalShell`, sin menú lateral). `permissions.ts` sin cambios y sin migración. Plan en `docs/planes/30-portal-cliente.md`.
- **Dashboard implementado** (`/dashboard`, staff): panel operativo con 4 KPIs del mes en curso (horas y coste estimado —mismo criterio de agregación que reportes—, proyectos activos, tareas abiertas), cronómetro en curso del usuario, reportes recientes y tareas en progreso. **Sin gráficas ni filtros**: el dashboard estadístico está clasificado como aplazable en los RF y queda como mejora futura. Plan en `docs/planes/31-dashboard.md`.
- **Asistente IA implementado** (`/assistant`, sección de negocio `INTERNAL+`, v1.15.0): PoC de lenguaje natural (docs/05 §2.3, CU-12). Única acción soportada: **registrar tiempo** — la instrucción se interpreta (IA real con `ANTHROPIC_API_KEY` exigiendo JSON estricto, o intérprete **simulado** por regex sin key), se resuelve la tarea contra la BD (hasta 5 candidatas en selector) y se muestra una **propuesta revisable**; solo al **confirmar** se registra, reutilizando `createTimeEntry` (validación, permisos y tarifa por defecto con snapshot). Traza `AiUsage` completa: `GENERATED` al interpretar, `ERROR` si la IA falla, `REVIEWED` al confirmar, `DISCARDED` al descartar. Sin migración. Plan en `docs/planes/32-asistente-ia.md`.

## Decisiones / convenciones en vigor

- **Roles** (`docs/adr/0010`): `SUPERADMIN > ADMIN > INTERNAL > CLIENT`. Modelo "Opera/Gestiona/Manda". Sección `users` = `ADMIN+`; secciones de negocio = `INTERNAL+`. Helpers en `src/lib/permissions.ts` (`can`, `canManageUser`, `isStaff`, `isAdmin`).
- **Patrón de permisos de negocio** (referencia: módulo `clients`): rutas/acciones con `requireStaff()` + comprobación por acción `can(role, action, section)` (también dentro de cada server action). `INTERNAL` obtiene `view/create/update`; `delete` solo `ADMIN+`. Es la plantilla a replicar en los siguientes módulos de negocio.
- **Borrado sin cascada**: bloquea si el registro tiene datos vinculados (se desactiva en su lugar). Incluye las **relaciones de auditoría inversas** (`deleteUser` cuenta `createdClients/updatedClients/createdProjects/updatedProjects/createdTasks/updatedTasks`; al añadir un módulo nuevo con auditoría hay que sumar sus relaciones inversas aquí). Reasignaciones que romperían la integridad también se bloquean (p. ej. cambiar el cliente de un proyecto con reportes/tarifas).
- **Auditoría**: `createdById`/`updatedById` por entidad (empezado en `User`), capturando el actor en las server actions.
- **Mensajes**: validación con `useActionState` (conserva datos en error, sin URL); éxito con flash en cookie httpOnly (`src/lib/flash.ts`); `AlertBanner` (`src/components/feedback/`) con colores semánticos, X y auto-cierre (configurable, `ALERT_AUTO_DISMISS_MS`). Lectura única: la cookie del flash se borra **al mostrarse** vía route handler `DELETE /api/flash` (fetch, no server action, para no disparar un refresh que oculte el aviso ni dejar la cookie viva en otras páginas). Los avisos de tipo **`error` no se auto-cierran** (se cierran con la X) para poder leerlos.
- **Títulos de cabecera** (`PageHeader`): el título indica siempre la sección y, si hay un registro, usa el formato **`Sección: valor`**. Listado en plural (`Usuarios`/`Clientes`); detalle y edición `Usuario: {nombre}` / `Cliente: {nombre}` (la edición se distingue por los botones de cabecera); alta `Nuevo usuario`/`Nuevo cliente`.
- **UI / patrón**: el módulo `users` es la **referencia a clonar**. Botones: ver=cian, editar/nuevo=verde turquesa (teal), eliminar=rojo, volver=marengo (`src/components/data/icon-action.tsx`). Pastillas de detalle con acento izquierdo por sección (`src/lib/section-config.ts`). Cabeceras solo con título (`PageHeader`, `items-center`).
- **Commits**: Conventional Commits (tipo en inglés, descripción en español). Cada cambio: rama propia + PR; descripción de PR en Markdown.
- **Versionado** (`README` > "Convención de versionado"): fuente en `src/lib/config.ts` (`APP_VERSION`). Revisión=`fix`/ajustes, subversión=`feat`, versión=hitos.
- **CI**: valida en PR (typecheck/lint/build/prisma); omite PRs solo-docs (`paths-ignore`).
- **Prisma Client**: se regenera en `postinstall` (`prisma generate`). Evita el error "Unknown argument" por cliente desactualizado tras un cambio de schema. Si aun así aparece: regenerar y reiniciar el dev server.
- **Tarifas y coste** (`docs/planes/28`): el modelo `Rate` (ámbito `SYSTEM`/`CLIENT`/`PROJECT`) es la **única fuente de tarifas**; se eliminó `baseRate` de Client/Project. Gestión de tarifas = **ADMIN+** (sección `rates`, fuera de `BUSINESS_SECTIONS`). El coste se **congela** como snapshot en el `TimeEntry` (`appliedHourlyRate` + `estimatedCost`; no se recalcula al cambiar una tarifa después, sí al editar el registro). El `TimeEntry` guarda además `rateId` (referencia, **`onDelete: SetNull`**) para preseleccionar la tarifa al editar y dar trazabilidad: borrar una tarifa anula el vínculo pero **no** altera el coste histórico. El defecto sugerido es la tarifa **predeterminada** (`isDefault`, una por ámbito; unicidad garantizada en la server action al guardar) del nivel más específico de la jerarquía; **no** hay fallback a "la más reciente": si ningún nivel aplicable tiene predeterminada, no se preselecciona ninguna y el usuario la elige a mano. Solo se aceptan tarifas **en ámbito** de la tarea (SYSTEM o del cliente/proyecto correspondiente): validado en servidor (`isRateInScope`) y filtrado en el selector, para no aplicar la tarifa de otro cliente; al editar se preserva la tarifa ya aplicada aunque haya quedado fuera de ámbito (v1.9.1). (Desviación consciente del plan 28, que preveía "sin FK"; el objetivo "borrado siempre seguro" se mantiene con `SetNull`.)
- **Cronómetro start/stop**: un **único** cronómetro activo por usuario (auto-detención del anterior); en curso = `START_STOP` con `endedAt = null` (excluido de los listados). Inicio/parada **atómicos** (transacción + `pg_advisory_xact_lock` vía `$executeRaw`, no `$queryRaw`) e **idempotentes** por tarea.
- **Inputs de hora**: se usan campos numéricos **HH/MM**, no `<input type="time">` nativo (devolvía valor vacío según el locale del navegador).
- **Sesión y login (Auth.js JWT)**: el callback `jwt` revalida el usuario contra la BD en cada petición (si se desactiva, su token deja de valer en la siguiente). Ante un **fallo de conexión** (errores `P1xxx`/inicialización de Prisma) se usa un mensaje **genérico** ("No se puede conectar con el servidor…", sin filtrar tipo de BD ni infra) y no se desloguea por un corte transitorio (se conserva el token); cualquier otro error de Prisma se re-lanza para no ocultar bugs de esquema. En el **login**, `authorize` distingue credenciales inválidas (`CredentialsSignin` → "Credenciales no válidas") de fallo de conexión (resto de `AuthError` → mensaje genérico en la propia pantalla de login, vía `?error=conexion`). Helper y mensaje centralizados en `src/auth.ts` (`isConnectionError`, `CONNECTION_ERROR_MESSAGE`). En el primer callback `jwt` tras el login, las claims (`role`/`status`/`clientId`…) se copian desde `user` **antes** de la revalidación, para que un corte de BD en ese instante no deje un token sin rol. (v1.11.2–1.11.4)

## Siguientes pasos (hoja de ruta priorizada)

Reportes (planes 29), **Portal de cliente** (v1.12.0, plan 30), **Dashboard** (v1.13.0, plan 31), **Total por proyecto** (v1.14.0, sin plan propio — heredero del plan 28; histórico `43-total-por-proyecto.md`) y **Asistente IA** (v1.15.0, plan 32, histórico `44-asistente-ia.md`) **cerrados**. Los fixes de revisión v1.11.1–1.11.4 también mergeados.

Con esto, la hoja de ruta funcional del MVP queda **completa**. Pendiente, por prioridad sugerida (actualizado el 2026-07-03):

1. **Opción C — tarifas automáticas por horario** (mejora futura, ver nota más abajo).
2. **Exportación a PDF** del reporte (fuera de alcance del plan 29; útil para entregar al cliente).
3. Pulido estético del portal de cliente (backlog).

> **Mejora futura (Opción C)**: tarifas automáticas por horario (estándar/extra/festivo) con reglas de día/franja/festivo, sugerencia + override y **partición** de registros que cruzan franjas (p. ej. 17:00–19:00 = 1 h estándar + 1 h extra). Anotada para después de que la Opción A funcione.

> **Deuda documental saldada (2026-06-30)**: se han escrito a posteriori los `docs/planes/26–28` y `docs/historico-ia/fase-04-implementacion/31–35` de los módulos Tiempos, cronómetro, sus fixes de revisión y Tarifas. A partir de aquí, documentar **en el mismo PR** (no acumular deuda).

> **Migración `remove_base_rate` revertida a DROP-only (2026-06-30, v1.8.2)**: el fix 1.8.1 había editado una migración **ya aplicada** para añadir un backfill `baseRate → Rate` (y reconciliado el checksum a mano). Es un anti-patrón (rompe el historial de migraciones de cualquier BD que aplicó la versión previa) y el backfill no aportaba nada: en una BD que ya hizo el `DROP` las columnas no existen, y en una fresca/pruebas no hay filas. Se revierte la migración a su forma original `DROP COLUMN` y se re-reconcilia el checksum local. **Regla**: no editar migraciones ya aplicadas; si hace falta migrar datos, va en una migración **nueva** y previa al cambio destructivo. Detalle en `docs/historico-ia/fase-04-implementacion/37-fix-revert-migracion-baserate.md`.

## Notas y dudas por resolver (del usuario)

> Apuntes y dudas para revisar más adelante. No son mejoras del producto ni del SaaS; son cuestiones de método y herramientas.

1. **Consumo de tokens.** Entender por qué cualquier pregunta consume miles de tokens (sobre todo al principio de la conversación) y cómo reducir el consumo.

2. **Base reutilizable para nuevos proyectos.**
   - En un CRM previo (Laravel + Node) los permisos eran intrínsecos de Laravel. ¿Cómo gestionarlos en proyectos con Next?
   - Definir el guion documental a crear en cada proyecto (RF, CU, etc.).
   - Cómo crear una base/plantilla para no partir de cero, contemplando dos tipos: webs estáticas (con BD) y aplicaciones tipo CRM. Valorar Skills, subagentes, etc.

3. **Revisión de reutilización y permisos.**
   - Revisar si usamos un framework propio y si todo está bien reutilizado, en especial la gestión de permisos.
   - Documentar/explicar cómo se gestionan los permisos actualmente.

## Checklist de cierre de PR

- [ ] Validar: `npm run typecheck && npm run lint && npm run build` (y migración Prisma si aplica).
- [ ] **Bump de versión** en `src/lib/config.ts` según el tipo de PR (revisión/subversión/versión).
- [ ] Actualizar el bloque **"Estado actual"** del `README.md` si cambió el estado.
- [ ] Actualizar **este documento** (estado, decisiones, próximos pasos, fecha).
- [ ] Registrar en `docs/planes/` y `docs/historico-ia/` si es un bloque relevante.
- [ ] Commit (Conventional Commits) + PR con descripción en Markdown.
