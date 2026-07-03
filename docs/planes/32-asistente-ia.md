# Plan 32 - Asistente IA (PoC de lenguaje natural)

Pantalla interna `/assistant` que interpreta una instrucción en lenguaje natural y propone una acción estructurada, con confirmación explícita antes de ejecutar (docs/05 §2.3, CU-12, RF-13).

## Objetivo

Demostrar el concepto de asistente/agente dentro del MVP: el staff escribe «Registra 1 hora y 30 minutos en la tarea “X” del cliente Y», el sistema devuelve una propuesta estructurada revisable y, solo si el usuario la confirma, registra el tiempo por el flujo estándar. Sin canales externos (WhatsApp, email…), que siguen siendo línea futura.

## Contexto y alcance contenido

- **Única acción soportada: `registrar_tiempo`** (la del ejemplo de docs/05 §2.3). Cualquier otra instrucción → «no soportada». Ampliar el catálogo (crear tareas, consultar horas…) sería sobrealcance para el TFM.
- **Sin migración**: el enum `AiUsageType.NATURAL_LANGUAGE_INTERPRETATION` y el modelo `AiUsage` (con `reportId` opcional) ya existían; la sección `assistant` ya estaba en `permissions.ts` como sección de negocio (`INTERNAL+`).
- Integración **enchufable** como la de reportes (`src/lib/ai.ts`): con `ANTHROPIC_API_KEY` interpreta la IA (JSON estricto); sin ella, un **intérprete simulado** por expresiones regulares que cubre el patrón del ejemplo (duración, tarea entre comillas, cliente, fecha «hoy»/«ayer»/`dd/mm/aaaa`). Limitación consciente: instrucciones libres solo se interpretan bien con API key.

## Decisiones (cerradas con el usuario)

- La confirmación **sí ejecuta** el registro (docs/05 §2.3: «no ejecutarse automáticamente sin confirmación»); CU-12 se actualiza para reflejarlo. RN-18 se mantiene: la IA nunca ejecuta de forma autónoma.
- La ejecución **reutiliza `createTimeEntry`** de `/times` (validación, permisos `create` en `times` y snapshot de coste), aplicando la **tarifa por defecto** de la jerarquía proyecto→cliente→sistema (`resolveDefaultRateId`), como sugiere el formulario manual.
- **Traza completa en `AiUsage`**: interpretar → `GENERATED` (instrucción y propuesta en `inputSummary`/`outputSummary`); fallo → `ERROR`; confirmar → `REVIEWED` (+`reviewedAt`); descartar → `DISCARDED`.
- Ambigüedad: si varias tareas coinciden, la propuesta muestra un selector (hasta 5 candidatas); la propuesta no es editable (para ajustes finos ya existe `/times/new`).

## Alcance (un PR, v1.15.0)

- `src/lib/ai.ts`: `interpretTimeInstruction` (IA + simulado) con tipos y resúmenes para la traza.
- `src/app/assistant/`: página (guard `requireStaff` + `can(view, assistant)`), formulario cliente en dos fases (interpretar → confirmar/descartar, una única server action con `intent`) y acciones con la traza `AiUsage`.
- Navegación: entrada «Asistente IA» en el bloque de negocio y accent de sección.
- Docs: CU-12 y ficha 5.10 actualizados a implementado.

## Fuera de alcance / mejora futura

- Más acciones (crear tarea, consultar horas, cambiar estados) y canales externos (agentes, WhatsApp, email).
- Edición de la propuesta en la propia tarjeta; historial de instrucciones en pantalla.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde. Prueba manual: instrucción del ejemplo (con y sin API key), ambigüedad con varias tareas, instrucción no soportada, confirmación (registro visible en `/times` con tarifa por defecto) y descarte (traza `DISCARDED`).
