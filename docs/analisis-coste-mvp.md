# Análisis de coste y valor del MVP

> Documento de análisis para la memoria del TFM. Estima el **valor de mercado**
> del MVP entregado y el **coste que habría tenido construirlo sin asistencia de
> IA**, para dimensionar el impacto de la metodología asistida por IA.
>
> Todas las cifras son **estimaciones de mercado (España, 2026)** con supuestos
> explícitos; no son presupuestos cerrados. Los datos de tamaño del proyecto (§1)
> sí son medidos directamente del repositorio.

## 1. Alcance real del proyecto (datos medidos)

| Métrica | Valor |
|---|---|
| Código fuente (TS/TSX en `src/`) | ~13.600 líneas (app 10.550 · componentes 2.106 · lib 703) |
| Páginas (`page.tsx`) | 34 |
| Módulos con lógica de servidor | 8 (`clients, projects, tasks, times, rates, reports, users, assistant`) |
| Componentes UI/reutilizables | 23 |
| Modelo de datos (Prisma) | 9 modelos · 13 enums · 11 migraciones |
| Documentación (`docs/`) | ~16.500 líneas en 154 ficheros (38 planes, 57 históricos IA, 11 ADRs) |
| Histórico Git | 292 commits · 2026-05-12 a 2026-07-04 (~54 días de calendario, 24 activos) |
| Stack | Next.js 16 · React 19 · TypeScript · Prisma · PostgreSQL · Auth.js · shadcn/ui · integración IA (Anthropic) |

**Funcionalidad entregada:** autenticación propia con jerarquía de 4 roles
(`SUPERADMIN/ADMIN/INTERNAL/CLIENT`) y permisos por sección; 6 módulos CRUD de
negocio; registro de tiempos manual y **cronómetro start/stop atómico**
(transacción + lock); sistema de **tarifas y coste** con snapshot congelado por
registro y jerarquía proyecto→cliente→sistema; **reportes** con agregación de
horas/coste y **generación de resumen con IA**; **portal de cliente** de solo
lectura; **dashboard** operativo con gráficas; **asistente de lenguaje natural**
que interpreta instrucciones y registra tiempo con confirmación; rediseño visual
completo. No es un CRUD de demostración, sino un MVP de SaaS full-stack real.

## 2. Esfuerzo real invertido (con IA) — dato medido

Registrado por el autor durante el desarrollo:

| Métrica | Valor |
|---|---|
| Jornadas de trabajo | **25** (parciales) |
| Horas efectivas aplicadas | **69,15 h** (≈ 8,6 jornadas de 8 h) |
| Ritmo aparente | ~13.600 líneas de código ÷ 69,15 h ≈ **~197 líneas/hora** |

Ese ritmo de ~197 líneas/hora es **inalcanzable escribiendo a mano**: refleja que
la IA asumió la mayor parte del tecleo, el diseño y la documentación, con el autor
dirigiendo, decidiendo y revisando. Es la referencia contra la que se compara el
coste convencional (§4).

## 3. Metodología de la estimación *sin IA*

El coste "sin IA" (§4-§5) es un **contrafactual**: cuánto costaría construir el
mismo alcance y calidad **a mano**, por un perfil *full-stack sénior*. Se estima
por dos métodos que convergen:

- **Esfuerzo por *features*:** descomposición del alcance en tareas y asignación
  de jornadas de sénior (tabla inferior).
- **Contraste por ratio LOC:** ~13.600 líneas de app ÷ ~15–25 líneas efectivas
  por hora escribiendo a mano (incluye diseño, pruebas, depuración e iteración)
  ≈ ~550–900 h ≈ **~70–110 jornadas**.
- Ambos métodos convergen en **~75–90 jornadas-persona** de perfil sénior
  (rango prudente; un sénior muy eficiente reutilizando *scaffolding* podría
  bajar a ~50–70).

Desglose por *features* (jornadas de sénior):

| Bloque | Jornadas |
|---|---|
| Setup del stack, CI, Docker, base de proyecto | 5–8 |
| Auth + 4 roles + permisos + guards | 5–7 |
| Modelo de datos + Prisma + 11 migraciones | 3–5 |
| 6 módulos CRUD de negocio (listado/detalle/alta/edición, validación, borrado seguro) | 20–24 |
| Time tracking (manual + cronómetro atómico + snapshot de coste) | 6–8 |
| Sistema de tarifas y coste | 5–6 |
| Reportes + resumen IA + trazabilidad `AiUsage` | 6–7 |
| Portal de cliente | 3–4 |
| Dashboard + gráficas | 3–4 |
| Asistente IA (lenguaje natural → acción estructurada) | 5–6 |
| Rediseño visual aplicado a toda la app | 5–6 |
| Endurecimiento, revisiones de código y fixes | 5–7 |
| **Total** | **~75–90 jornadas** |

Ratios de mercado empleados (España, 2026):

- Freelance sénior full-stack: ~€400–500/día (≈ €50–65/h).
- Estudio pequeño: ~€500–700/día equivalente.
- Coste interno de un sénior con overhead (~30%): ~€250–320/día.

## 4. Precio a cobrar a un cliente por el MVP

Precio **cerrado y por valor** (no coste-plus puro), según proveedor:

| Proveedor | Precio del MVP |
|---|---|
| Freelance sénior | ~€32.000 – 45.000 |
| Estudio pequeño | ~€40.000 – 60.000 |
| Agencia | €60.000 – 90.000+ |

**Cifra de referencia para una propuesta (freelance/estudio): ~€38.000–48.000.**

Matiz: los ~16.500 líneas de documentación responden al rigor exigido por el TFM
(planes, históricos, ADRs). A un cliente no se le factura esa exhaustividad
académica —sí un documento de diseño y las decisiones técnicas relevantes—, por
lo que la documentación infla el volumen pero no proporcionalmente el precio.

## 5. Coste de construir el MVP **sin** asistencia de IA

Construir el mismo alcance y calidad **a mano** costaría ~75–90 jornadas de un
perfil sénior (§3). Frente a las **69,15 h reales con IA** (§2), esto supone
**~9–10× más horas-persona**: la IA no solo comprime el calendario y el nº de
personas, sino que **reduce drásticamente las horas-persona** al absorber el
tecleo, buena parte del diseño y casi toda la documentación, además de elevar la
calidad (arquitectura, trazabilidad, revisiones).

**Personal mínimo:** 1 desarrollador full-stack **sénior** durante **~4–4,5
meses** a jornada completa. Para alcanzar esta calidad y ritmo sin IA, lo
habitual sería un equipo pequeño (**1 sénior + 1 junior en ~2,5–3 meses** de
calendario) más aportes parciales que aquí absorbió la IA: **UX/diseño,
QA/testing, redacción técnica y algo de DevOps**.

**Coste económico:**

| Vía | Cálculo | Coste |
|---|---|---|
| Interno (nómina) | 80–95 jornadas × ~€280/día (sénior con overhead) | ~€22.000 – 27.000 |
| Externalizado | 80–95 jornadas × €400–550/día | ~€32.000 – 52.000 |

En **meses-persona:** ~4–4,5 con un sénior; ~6–7 si el perfil es *mid* y necesita
más apoyo/supervisión.

## 6. Contraste: con IA vs. sin IA

| | Con IA (real, medido) | Sin IA (estimado) | Factor |
|---|---|---|---|
| Horas-persona | **69,15 h** | ~600–720 h (75–90 jornadas) | **~9–10×** |
| Jornadas | 25 (parciales) | ~75–90 (de 8 h) | ~3–3,6× |
| Calendario | ~54 días, a tiempo parcial (TFM) | ~4–4,5 meses a jornada completa | — |
| Personal | 1 persona (estudiante) + IA | 1 sénior full-stack (o equipo mixto) | — |
| Coste de caja | ≈ solo el *tooling* de IA (~€20–200/mes) | €22.000–52.000 (interno/externo) | — |
| Resultado | MVP de ~€38–48k de valor de mercado | El mismo | — |

## 7. Conclusión

La asistencia de IA permitió que **una sola persona, a tiempo parcial y con coste
de caja cercano a cero**, entregara en **69,15 h reales** un producto cuyo
**valor de mercado ronda los €38.000–48.000** y cuyo **coste de construcción
convencional habría sido de €22.000–52.000 y ~4–4,5 meses-persona (~600–720 h)**.
El impacto se concentra en **~9–10× menos horas-persona** —la IA absorbe tecleo,
diseño y documentación— y en la **reducción de calendario, de personas y de coste
de caja**, junto con una **elevación del listón de calidad** (arquitectura por
capas, decisiones documentadas en ADRs, control de alcance y revisiones de código)
por encima de lo esperable en un TFM individual.

---

> **Supuestos y límites.** Ratios de mercado España 2026; jornada de 8 h; perfil
> de referencia full-stack sénior. El esfuerzo real con IA (25 jornadas / 69,15 h)
> lo registró el autor durante el desarrollo; el calendario se corrobora con el
> histórico Git. El coste "sin IA" es un **contrafactual estimado** que asume
> construir el mismo alcance y calidad a mano. No se incluyen costes de
> infraestructura de producción, licencias de terceros ni mantenimiento posterior.
