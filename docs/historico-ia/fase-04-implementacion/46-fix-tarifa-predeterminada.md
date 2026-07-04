# Histórico IA - Fix [10.1] tarifa de sistema predeterminada + avisos de coste

## Prompt enviado

> vae, pues vamos a por el siguiente paso para acabar el mvp

(Siguiente tarea acordada al cerrar la sesión anterior: revisar el sistema de
tarifas, backlog ítem [10].)

## Investigación

Dos agentes Explore mapearon el sistema de tarifas/coste. Hallazgos:
- **10.1 confirmado**: `resolveDefaultRateId` (`times/rate-cost.ts:56-78`) filtra por
  `ACTIVE && isDefault` y devuelve `""` si ningún nivel de la jerarquía tiene
  predeterminada → coste null silencioso, sobre todo en el cronómetro
  (`closeTimer` → `resolveDefaultSnapshot` → EMPTY_SNAPSHOT).
- **10.2 NO reproducible**: el selector ya filtra por ámbito (`isRateInScope` en
  `time-form.tsx` + revalidación en `actions.ts`); el backlog iba desfasado.
- **10.3**: no existe noción de categoría/tipo de trabajo; feature nueva con
  migración.

## Decisiones (con el usuario, vía preguntas)

- 10.2: no tocar código, marcar resuelto en backlog.
- 10.1: enfoque **"exigir predeterminada + avisar"** (sin fallback automático).
- 10.3: aplazar.

## Resultado

- **`src/app/rates/actions.ts`**: helper `countSystemDefault(tx)` + centinela
  `LastSystemDefaultError`. `createRate` auto-marca `isDefault` la primera SYSTEM
  activa. `updateRate`/`deleteRate` comprueban el invariante dentro de la
  transacción **solo si la tarifa era la predeterminada de sistema activa**, y
  bloquean con mensaje si la dejarían a 0 (sin bloquear ediciones ajenas ni la
  reasignación a otra SYSTEM).
- **`src/app/times/actions.ts`**: `closeTimer` devuelve `{ minutes, priced }`;
  `stopTimer` emite flash `warning` cuando el registro queda sin coste; `startTimer`
  ignora `priced`. Copy de éxito matizado en `createTimeEntry`/`updateTimeEntry`
  cuando no se asignó tarifa.
- **`src/app/rates/page.tsx`**: `count` de SYSTEM `ACTIVE`+`isDefault`; banner
  `AlertBanner type="warning"` persistente si es 0.
- **`src/lib/config.ts`**: v1.16.4.
- Docs: plan 34, este histórico, backlog (10.2 resuelto / 10.1 hecho / 10.3
  aplazado), estado-proyecto y README.

Sin migración Prisma. Sembrado por script e índice único parcial quedan como
notas de futuro.

## Validación

`typecheck`, `lint`, `build` en verde + prueba end-to-end en dev con login real
(banner, cronómetro sin/ con coste, guardas de invariante, reasignación).

## PR

`fix: garantizar tarifa de sistema predeterminada y avisar cuando el cronómetro guarda sin coste (v1.16.4)`.
