# Plan 36 - [13] Importes solo ADMIN+: INTERNAL no ve costes ni tarifas

Cierre de la decisión de negocio [13] del backlog (última pieza del saneamiento del MVP): ¿debe el rol `INTERNAL` ver costes (€)?

## Decisión (del usuario)

- **ADMIN+**: crea y gestiona tarifas; ve todas las tarifas, todos los costes y todos los reportes (sin cambios).
- **INTERNAL**: registra tiempos y **elige tarifa por nombre/ámbito** (normal, horas extra, festivo…), pero **no ve ningún importe**: ni €/h de las tarifas ni costes (€) propios o agregados. Un trabajador no debe ver lo que la empresa cobra por su trabajo.

Extiende la sensibilidad que ya tenía la *gestión* de tarifas (ADMIN+, plan 28) a la *visualización* de importes. Cambio de regla de negocio → **v1.17.0**.

## Alcance (un PR)

- **`src/lib/permissions.ts`**: helper semántico `canViewCosts(role) = isAdmin(role)` — único punto donde vive la regla; toda la UI condiciona con él.
- **Server components** (basta con no renderizar; nada viaja al navegador): `/times` (columna y total de coste), `/times/[id]` (tarifa €/h y coste; INTERNAL ve solo el **nombre** de la tarifa aplicada), detalle de tarea y de proyecto (coste por registro y totales), `/reports` (columna de coste) y `/reports/[id]` (campo de coste), dashboard (KPI "Coste estimado" oculto; el grid pasa a 3 columnas para INTERNAL).
- **Selector de tarifas** (client component → hay que cortar el dato en origen): `toRateOptions(rates, includeAmounts)` envía `hourlyAmount: null` para roles sin permiso — el importe **no viaja en el payload RSC**, no solo se oculta. `RateOption.hourlyAmount` pasa a `number | null`; `rateLabel` muestra «Nombre — Ámbito» sin €/h y la opción vacía pasa de «Sin tarifa (sin coste)» a «Sin tarifa».
- El cálculo y el snapshot de coste en servidor **no cambian**: el coste se sigue calculando y guardando igual; simplemente INTERNAL no lo ve.

## Fuera de alcance

- `/rates` ya era ADMIN+ (sin cambios). El asistente IA no muestra importes. El portal CLIENT ya no veía costes (RN-17). Sin migración Prisma.
- Nota funcional: RF-09 describía al "usuario interno" revisando "horas y costes estimados" sin distinguir INTERNAL de ADMIN; esta decisión lo concreta — los costes son de ADMIN+. No se reescriben los docs funcionales cerrados; queda registrado aquí y en `estado-proyecto.md`.

## Validación

`typecheck`/`lint`/`build` en verde. Prueba con ambos roles: como INTERNAL, ninguna pantalla muestra € ni €/h (verificado también en el HTML servido, no solo visualmente) y el selector de tarifas lista por nombre/ámbito; como ADMIN, todo idéntico a antes. Registrar tiempo como INTERNAL con tarifa → el coste se guarda en BD y lo ve ADMIN.
