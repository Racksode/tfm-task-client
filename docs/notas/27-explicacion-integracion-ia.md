# Nota 27 — Integración de IA: resúmenes de reporte y Asistente IA

## Qué se ha hecho

El proyecto tiene dos funcionalidades de IA, ambas sobre la misma pieza (`src/lib/ai.ts`):

1. **Resumen de reporte para el cliente** (v1.10–1.11, plan 29): `generateProfessionalSummary` convierte las notas técnicas del periodo en un texto orientado al cliente (`Report.aiSummary`).
2. **Asistente IA** (v1.15.0, plan 32): `interpretTimeInstruction` interpreta una instrucción en lenguaje natural («Registra 1 hora y 30 minutos en la tarea “X” del cliente Y») y devuelve una **propuesta estructurada** que el usuario debe **confirmar** en `/assistant` antes de que se registre nada.

## Por qué así

- **Integración enchufable**: con `ANTHROPIC_API_KEY` se llama a la API de Claude (modelo `AI_MODEL`, por defecto Haiku 4.5); sin key, cada función tiene un **respaldo local sin coste ni red** (resumen por plantilla; intérprete por expresiones regulares que cubre el patrón del ejemplo). Así la app se puede desarrollar, probar y **defender en la exposición** sin depender de una key ni de la red.
- **La IA propone, el usuario dispone** (RN-18/RN-19): el resumen es revisable (flujo `DRAFT→GENERATED→REVIEWED`) y el asistente **nunca ejecuta de forma autónoma** — la acción real (crear el registro de tiempo) solo ocurre tras la confirmación explícita y pasa por el **flujo estándar** (`createTimeEntry`: validación, permisos y tarifa por defecto con snapshot). No hay un camino "mágico" paralelo que se salte las reglas del dominio.
- **JSON estricto en la interpretación**: el prompt del intérprete exige un único objeto JSON con campos cerrados (acción/tarea/cliente/minutos/fecha); la respuesta se parsea y valida campo a campo, y un JSON inválido se registra como error (no se intenta "adivinar").

## Conceptos y archivos

- `src/lib/ai.ts` — las dos funciones y sus tipos; único punto que toca el SDK `@anthropic-ai/sdk`.
- `src/app/reports/actions.ts` — generación/regeneración del resumen (con bloqueo por datos obsoletos, ver estado-proyecto).
- `src/app/assistant/` — página, formulario en dos fases y server action única con `intent` (interpretar/confirmar/descartar).
- Modelo `AiUsage` — **traza de todo uso de IA**: tipo (`REPORT_SUMMARY` / `NATURAL_LANGUAGE_INTERPRETATION`), solicitante, resúmenes de entrada/salida y estado (`GENERATED`, `REVIEWED`, `DISCARDED`, `ERROR`). Sirve de evidencia de auditoría (criterios de docs/05 §5).

## Implicaciones y límites

- El asistente solo soporta **una acción** (`registrar_tiempo`); otras instrucciones se rechazan explícitamente. Ampliar el catálogo o añadir canales externos (WhatsApp, email, agentes) es **línea futura SaaS**, no TFM.
- El intérprete simulado es deliberadamente limitado (duración + tarea entre comillas + cliente + fecha «hoy»/«ayer»/`dd/mm/aaaa`); instrucciones libres requieren la IA real.
- El coste de la llamada es acotado (`max_tokens` 1024/512) y no hay streaming ni reintentos: si la API falla, se informa y queda traza `ERROR`.
