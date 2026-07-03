# Histórico IA - Asistente IA (PoC de lenguaje natural)

## Prompt enviado

> mergeado y limpio

(Tras cerrar el total por proyecto, v1.14.0; la PoC de lenguaje natural era el
punto 1 restante de la hoja de ruta.)

## Plan propuesto

Plan `docs/planes/32-asistente-ia.md`. Pantalla `/assistant` con una única
acción soportada (`registrar_tiempo`), interpretación enchufable (IA real o
simulada por regex), propuesta revisable con selector si hay varias tareas
candidatas, confirmación explícita que reutiliza `createTimeEntry` (con tarifa
por defecto) y traza `AiUsage` completa (GENERATED/REVIEWED/DISCARDED/ERROR).
Sin migración: enum, modelo y sección de permisos ya existían.

## Revisión humana

Aprobado ("adelante") tal cual: solo `registrar_tiempo`, con confirmación y
traza completa.

## Resultado

- **`src/lib/ai.ts`**: `interpretTimeInstruction(instruction, todayIso)` →
  propuesta `{supported, taskQuery, clientQuery, minutes, workDate}` + datos de
  traza. Con API key: prompt de sistema que exige JSON estricto (acción,
  tarea, cliente, minutos, fecha; fechas relativas resueltas con la fecha
  inyectada). Sin key: intérprete simulado por regex (duración «2 h», «90
  minutos», «1 hora y media»; tarea entre comillas; cliente tras «cliente …»;
  fecha «hoy»/«ayer»/`dd/mm/aaaa`).
- **`src/app/assistant/`**: página con guard (`requireStaff` +
  `can(view, assistant)`, sección de negocio ya existente), formulario cliente
  de dos fases con una única server action (`intent` =
  interpretar/confirmar/descartar) y `useActionState`.
  - Interpretar: traza `AiUsage` `GENERATED` (o `ERROR` si la IA falla),
    resolución de la tarea contra la BD (`contains` insensible, filtrada por
    cliente si se menciona, hasta 5 candidatas en selector).
  - Confirmar: verifica propiedad de la traza, resuelve la **tarifa por
    defecto** (`resolveDefaultRateId`) y llama a `createTimeEntry` con un
    FormData de registro manual (hereda validación, permisos y snapshot de
    coste); marca `REVIEWED` y redirige a `/times` con flash. Si la creación
    devuelve error, revierte la traza a `GENERATED`.
  - Descartar: marca `DISCARDED` sin efecto alguno.
- Navegación: «Asistente IA» (icono Sparkles) en el bloque de negocio; accent
  `border-l-fuchsia-500`.
- Docs: CU-12 (flujo con confirmación, RN-18 intacta) y ficha 5.10 →
  Implementado. Versión bump a **1.15.0**. Sin migración.

## Pendiente

- Opción C (tarifas por horario) y export PDF del reporte, según hoja de ruta.
- Más acciones del asistente y canales externos = línea futura SaaS.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde.
