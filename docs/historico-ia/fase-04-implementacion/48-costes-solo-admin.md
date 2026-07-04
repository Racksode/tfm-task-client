# Histórico IA - [13] Importes solo ADMIN+: INTERNAL sin costes ni tarifas

## Prompt enviado

> perfecto, todo mergeado y limpio. vamos a por el siguiente punto

(Última pieza del saneamiento del MVP: la decisión [13] del backlog.)

## Investigación

Un agente Explore levantó el mapa exhaustivo de los 12 puntos donde se pintan
costes (€) o tarifas (€/h) al staff, con su estado de gating: no existía ningún
gating de importes por rol (solo filtrado por ownership en times/tarea/proyecto).
INTERNAL veía además agregados globales (KPI de coste del dashboard, costes de
reportes) y el €/h de las tarifas en el selector del formulario de tiempos.

## Decisión (del usuario)

Desglose por rol: ADMIN+ gestiona tarifas y ve todos los importes; **INTERNAL
registra tiempos y elige tarifa por nombre/ámbito (normal, extra…), pero no debe
ver ningún importe** — un trabajador no ve lo que la empresa cobra por él.

## Resultado

- **`permissions.ts`**: helper `canViewCosts(role) = isAdmin(role)` (la regla
  vive en un único punto, junto a isAdmin/isStaff).
- **7 páginas server** condicionadas con `canViewCosts`: `/times` (columna y
  total), `/times/[id]` (tarifa €/h y coste; queda solo el nombre de la tarifa),
  detalle de tarea y de proyecto (costes y totales), `/reports` (columna),
  `/reports/[id]` (campo), dashboard (KPI de coste oculto, grid a 3 columnas).
- **Selector de tarifas**: `toRateOptions(rates, includeAmounts)` — para
  INTERNAL los importes se envían a `null` desde el servidor (no viajan en el
  payload RSC; en un client component ocultar en UI no basta).
  `RateOption.hourlyAmount: number | null`; `rateLabel` sin €/h; opción vacía
  «Sin tarifa» sin la coletilla «(sin coste)».
- El cálculo/snapshot de coste en servidor no cambia.
- `config.ts`: **v1.17.0** (cambio de regla de negocio). Docs: plan 36, este
  histórico, backlog [13] hecho, estado-proyecto (nueva convención "importes =
  ADMIN+" y **saneamiento del MVP completado**), README.

## Validación

`typecheck`/`lint`/`build` en verde + verificación en dev con ambos roles
(INTERNAL sin ningún € en HTML servido; ADMIN idéntico a antes).

## PR

`feat: los importes (costes y tarifas) pasan a ser visibles solo para ADMIN+ (v1.17.0)`.
