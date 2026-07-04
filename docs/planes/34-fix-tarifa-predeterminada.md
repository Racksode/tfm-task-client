# Plan 34 - Fix [10.1]: garantizar tarifa de sistema predeterminada + avisar sin coste

Cierre del bug **[10.1]** del sistema de tarifas (backlog "Cola priorizada", ítem [10]): la tarifa no se aplicaba correctamente al registrar tiempo. Último paso funcional para dar el MVP por cerrado y pulido.

## Objetivo

`resolveDefaultRateId` (`src/app/times/rate-cost.ts`) solo considera tarifas `ACTIVE && isDefault` en la jerarquía proyecto→cliente→sistema; si **ningún nivel tiene predeterminada**, devuelve vacío y el coste queda en **null en silencio**, sobre todo en el **cronómetro** (que no tiene selector). Enfoque acordado con el usuario: **"exigir predeterminada + avisar"**, sin fallback automático a otra tarifa.

## Decisiones (cerradas con el usuario)

- **10.2** (el selector no filtra por ámbito): **ya funciona** en el código actual (`isRateInScope` en el formulario + revalidación en servidor); el texto del backlog estaba desfasado. **No se toca código**, solo se marca resuelto.
- **10.1**: (a) garantizar que **siempre exista** una tarifa `SYSTEM` activa y predeterminada; (b) **avisar** de forma visible cuando el coste no se pueda calcular. Sin fallback automático.
- **10.3** (conceptos de trabajo: desplazamientos, soporte técnico…): **aplazado**; es feature nueva con migración (no existe hoy noción de categoría/tipo de trabajo). Queda en backlog.

## Alcance (un PR, v1.16.4)

### Garantía de la predeterminada de sistema — `src/app/rates/actions.ts`
Invariante: siempre ≥1 `Rate` con `scope=SYSTEM AND status=ACTIVE AND isDefault=true`.
- Helper `countSystemDefault(tx)` + error centinela `LastSystemDefaultError` (revierte la transacción y se traduce a mensaje de usuario, no a 500).
- `createRate`: **auto-marca** `isDefault` la primera tarifa SYSTEM activa cuando no hay ninguna.
- `updateRate` / `deleteRate`: dentro de la transacción, **solo si la tarifa editada/borrada era la predeterminada de sistema activa**, se comprueba el invariante tras el cambio; si quedaría a 0, se bloquea con mensaje (no se bloquean ediciones de tarifas ajenas si el sistema ya estaba sin predeterminada — ese estado lo cubre el banner). Reasignar la predeterminada a otra SYSTEM en la misma operación no se bloquea.

### Avisos — `src/app/times/actions.ts` y `src/app/rates/page.tsx`
- `closeTimer` devuelve `{ minutes, priced }`; `stopTimer` emite flash **`warning`** cuando el registro se guarda sin coste (con y sin coste tienen copy distinto). `startTimer` (que cierra el anterior al cambiar de tarea) ignora `priced`.
- Alta/edición manual con "Sin tarifa": no se bloquea (es elección explícita); copy de éxito matizado "(sin coste: no se asignó tarifa)".
- **Banner proactivo** en `/rates`: si no hay predeterminada de sistema, `AlertBanner type="warning"` persistente (no flash) invitando a crearla.

## Fuera de alcance / notas

- **Sin migración Prisma.** Todo es lógica + UI.
- **Sembrado** de la tarifa de sistema: no por migración (un importe placeholder produciría costes falsos). La existencia se garantiza con auto-marcado + guardas + banner que guía al admin a crearla con importe real. Script `scripts/seed-default-rate.mjs` (importe por env) queda como opción futura para despliegues deterministas.
- **Índice único parcial** en BD para "≤1 isDefault por ámbito": hardening futuro (Prisma no expresa índices parciales de forma nativa).
- El cronómetro resuelve la tarifa **al detener**, no al iniciar: observación documentada, fuera de alcance.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde. Prueba manual: sin predeterminada → banner en `/rates` + cronómetro guarda sin coste con aviso `warning`; crear la primera SYSTEM → auto-predeterminada y banner desaparece; guardas (desactivar/desmarcar/cambiar ámbito/borrar la única) bloqueadas; reasignación a otra SYSTEM permitida; con predeterminada, cronómetro calcula coste; manual "Sin tarifa" con copy matizado.
