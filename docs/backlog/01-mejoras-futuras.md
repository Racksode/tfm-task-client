# Backlog de mejoras futuras

## Objetivo

Registrar mejoras detectadas durante la implementación y validación del MVP que no bloquean el avance actual, pero que conviene conservar para fases posteriores.

Este documento evita mezclar mejoras de experiencia de usuario, componentes reutilizables o arquitectura futura con cambios funcionales prioritarios del MVP.

## Criterio de decisión

Cuando aparezca una mejora durante el desarrollo:

```text
¿Bloquea funcionalmente el MVP?
  Sí  -> se corrige en la fase actual.
  No  -> se registra en este backlog.
```

---

## Cola priorizada (actualizado 2026-07-04)

Consolidación de la lista **Mejoras TFM UI/UX** del usuario y de las líneas futuras del rediseño 1A (v1.16.x). Orden: **de más sencilla a más compleja**, con la **prioridad** anotada por ítem (🔴 alta · 🟠 media · ⚪ baja). Los `[n]` remiten a la numeración original del usuario. Cada ítem, al abordarse, se convierte en su propio plan + rama + PR.

### Nivel 1 — Rápidas (quick wins y bugs)

1. ✅ **[17] Bug del datepicker** *(hecho, v1.16.5, plan 35)*: el `<input type="date">` nativo fallaba al teclear (comportamiento distinto por navegador/SO). Sustituido por un **datepicker propio** (`DateField`): máscara **dd/mm/aaaa** (barras automáticas), validación en vivo y **calendario desplegable** (Popover + react-day-picker, locale es), con parseo unificado a medianoche local (`src/lib/dates.ts`) y sin pérdida silenciosa en proyectos/tareas. *Pendiente menor: pulido visual fino del calendario en Safari (funcional; ajustes de ancho/appearance ya aplicados, revisar estética con calma).*
2. 🔴 **[11] Indicador de "trabajando"** en acciones lentas de servidor/IA (regenerar resumen, recalcular, marcar revisado…): spinner o estado *pending* con `useFormStatus`. Hoy el cambio tarda y no hay feedback.
3. 🔴 **[3] Click simple = ver** en los listados (el doble-clic a editar ya está). Reutiliza `ClickableRow`.
4. 🟠 **[1] Mostrar/ocultar contraseña** (icono ojo) mientras se escribe, en login y en altas/edición (nunca recupera del servidor).
5. 🟠 **[8·9] Ver tarifa(s) asociada(s)** en el detalle de cliente / proyecto / tarea (hoy no se muestran).
6. ✅ **[13] Costes solo ADMIN+** *(decidido y hecho, v1.17.0, plan 36)*: INTERNAL registra tiempos y elige tarifa por nombre/ámbito, pero **no ve ningún importe** (ni €/h ni costes, propios o agregados) en toda la app; los importes ni siquiera viajan al navegador en el selector de tarifas. Regla centralizada en `canViewCosts` (`permissions.ts`).

### Nivel 2 — Media

7. 🟠 **[2] Campos obligatorios**: leyenda de obligatorios + validación real por módulo. Detalle acordado:
   - Usuarios: nombre, email, rol, estado y contraseña (esta última solo obligatoria en el alta).
   - Clientes: nombre, email, empresa, estado (y valorar exigir una **tarifa** asociada: ⚠️ `baseRate` se retiró del esquema — las tarifas son entidades `Rate` por ámbito, así que "exigir tarifa" se define junto a la revisión de tarifas [10], no como campo del formulario).
   - Proyectos: nombre, cliente, estado (ídem tarifa que en clientes; **fechas opcionales**).
   - Tareas: nombre, proyecto, responsable, estado y prioridad (**fechas opcionales**; a futuro, derivar fechas del proyecto de la primera/última tarea, informativo y con opción de aplicar).
   - Tiempos: proyecto, tarea, fecha, horas/minutos o inicio/fin, y descripción.
8. 🟠 **[5] Control de cambios**: al pulsar "volver"/"cancelar" con un formulario modificado, preguntar si se descartan los cambios (guard de *dirty form*).
9. 🟠 **[6] Paginación** en listados, empezando por Tiempos (los registros empiezan a crecer).
10. 🟠 **[7] Navegación anterior/siguiente** entre registros desde el propio detalle (en la parte superior).
11. 🟠 **[16] Login más vistoso** (logo del cliente, marca).
12. 🟠 **[12] Estética del portal de cliente** y mejorar la información mostrada.
13. ⚪ **[4] Changelog / "Novedades"**: diario de cambios por versión/subversión/revisión para mostrar a los usuarios qué aporta cada release. Enlaza con el versionado automático (ver sección "Versionado y entrega").
14. ⚪ **Buscador global** en el topbar (línea futura del rediseño; requiere backend de búsqueda).
15. ⚪ **Modo oscuro** (toggle; los tokens `.dark` ya existen en `globals.css`).
16. ⚪ **Notificaciones** (campana) en el topbar (línea futura del rediseño; requiere backend de eventos).

### Nivel 3 — Grandes / complejas

17. **[10] Revisar el sistema de tarifas**:
    - ✅ 10.1 *(hecho, v1.16.4, plan 34)* — "no aplica correctamente la tarifa": el coste quedaba en null si ningún nivel tenía predeterminada. Resuelto con enfoque "exigir predeterminada + avisar": se garantiza siempre una tarifa de sistema predeterminada (auto-marcado + guardas) y se avisa cuando el cronómetro guarda sin coste (flash + banner en `/rates`).
    - ✅ 10.2 *(resuelto/verificado)* — el selector **ya filtra** por ámbito proyecto/cliente/sistema (`isRateInScope` + revalidación en servidor); el reporte del backlog estaba desfasado. Sin cambios de código.
    - ⏳ 10.3 *(aplazado — feature nueva)* — encajar conceptos de trabajo (desplazamientos, soporte técnico, etc.). Hoy no existe noción de categoría/tipo de trabajo en `Rate` ni `TimeEntry`; requiere nuevo campo/enum + migración + UI. Plan aparte.
18. 🟠 **[15] Ampliar el dashboard**: más métricas/gráficas, toggle **Semana/Mes** en la gráfica de horas, **tendencia** en los KPIs de proyectos/tareas (counts) y filtros.
19. 🟠 **[18] Ampliar el soporte IA**: generar cliente, proyecto, tarea y tiempos, y **buscar** cliente/proyecto/tarea/tiempos (hoy el asistente solo registra tiempo).
20. ⚪ **[14] Importador** de tareas, reportes, etc. (CSV/Excel).
21. ⚪ **Sistema multi-idioma (i18n)** *(nuevo)*: toda la UI está hoy en español hardcodeado (textos en JSX, mensajes de las server actions, labels, formateadores `es-ES`). Internacionalizar requiere extraer todos los textos a catálogos de traducción (p. ej. `next-intl` o `next-i18next`), gestionar el locale (preferencia por usuario o navegador) y parametrizar los formateadores de fecha/número/moneda. Cambio transversal y grande; conviene abordarlo como fase propia. Los `Intl.*` ya usados facilitan la parte de formato.

> Nota: varios de estos ítems ya aparecían dispersos en las secciones temáticas de abajo (paginación, búsqueda, estética del portal, versionado automático); esta cola es la vista **accionable y priorizada**, y las secciones temáticas quedan como contexto.

---

## UI / UX

- Revisar el comportamiento inicial del formulario de usuarios.
  - Estado actual: puede mostrar el usuario conectado para edición.
  - Alternativa futura: formulario vacío hasta seleccionar un usuario.
- Limpiar formularios después de guardar correctamente.
- Añadir mensajes de éxito/error más cómodos para el usuario.
  - Botón de cierre manual.
  - Auto-desaparición tras unos segundos.
  - Tiempo configurable según tipo de mensaje.
- Mejorar la presentación visual general de las pantallas.
- Añadir navegación principal.
- Añadir encabezados de página consistentes.
- Añadir estados vacíos cuando no existan datos.
- Añadir breadcrumbs si la navegación empieza a crecer.
- Revisar iconografía y jerarquía visual.
- Pulir la estética del portal de cliente (`/portal`): la v1.12.0 es funcional pero visualmente básica (jerarquía, espaciados, quizá tarjetas por proyecto o un resumen superior). Anotado el 2026-07-02 al validar el portal.

---

## Componentes reutilizables

Crear una base de componentes comunes para no repetir soluciones en cada módulo.

Posibles componentes:

- `PageHeader`
- `Alert`
- `Toast`
- `DataTable`
- `FormCard`
- `EmptyState`
- `ConfirmDialog`
- `Modal`
- `Pagination`
- `SearchInput`
- `FilterBar`

---

## Listados y administración

- Crear componente reutilizable de listado.
- Añadir acciones por fila.
- Añadir paginación.
- Añadir ordenación por columnas.
- Añadir filtros básicos.
- Añadir búsqueda.
- Evaluar acciones masivas en fases posteriores.

---

## Seguridad y permisos

- Mantener la separación básica entre usuarios `INTERNAL` y `CLIENT`.
- Evaluar permisos más granulares si el MVP lo requiere.
- Evaluar roles adicionales solo si se aprueban explícitamente.
- No introducir `ADMIN` ni `MEMBER` sin decisión documentada posterior.
- Registrar acciones relevantes mediante auditoría cuando se implemente esa capa.

---

## Arquitectura reutilizable

Evaluar si la base actual puede convertirse en una plantilla propia para futuros proyectos.

Elementos potencialmente reutilizables:

- Next.js con App Router.
- TypeScript.
- Prisma.
- PostgreSQL.
- Auth.js / NextAuth.
- Gestión mínima de usuarios.
- Roles básicos.
- Docker Compose para entorno local.
- CI básica.
- Estructura de documentación.
- Scripts de bootstrap controlado.

Aspectos que probablemente variarán según proyecto:

- Modelo de dominio.
- Roles y permisos específicos.
- Layout y branding.
- Módulos funcionales.
- Reglas de negocio.
- Integraciones externas.
- Nivel de multi-tenant.
- Necesidades de auditoría.

---

## Versionado y entrega

- Automatizar el versionado (`versión.subversión.revisión`) con `release-please` o `semantic-release`: bump, changelog y tag automáticos al mergear a `main`, a partir de los tipos de commit (`feat` → subversión, `fix` → revisión, `BREAKING` → versión). Implica añadir tooling de CI/CD (tarea aparte y aprobada). De momento el versionado es manual en `src/lib/config.ts` (ver "Convención de versionado" en el README).

---

## Deuda técnica

- **Fechas "solo-día" como `@db.Date` (TZ-agnóstico)** *(revisión Codex, v1.16.5)*: las fechas de solo día (`project.startDate/expectedEndDate`, `task.functionalStart/functionalEnd`, `report.periodStart/End`, `timeEntry.workDate`) se guardan como `DateTime`, lo que es frágil ante zona horaria. Hoy conviven filas legacy con **medianoche UTC** (ruta antigua `new Date("aaaa-mm-dd")`) y nuevas con **medianoche local** (`parseSpanishDate`). En el despliegue actual (Europe/Madrid, offset +) `formatSpanishDateInput` (getters locales) muestra ambas en el día correcto → **no hay bug visible**. Pero en un despliegue con **offset negativo** las filas legacy retrocederían un día al editarlas.

  Arreglo definitivo: migrar esas columnas a **`@db.Date`** de Postgres (tipo *date*, sin hora/TZ), normalizando cada fila a su **día de calendario local** (el que la app ya muestra), y ajustar los helpers de `src/lib/dates.ts` a getters UTC para esos campos. Alternativa ligera (no portable): normalizar todo a medianoche local.

  ⚠️ **Cuidado con la conversión SQL** (verificado en BD): estas columnas son `timestamp without time zone` y **guardan el instante en UTC**, con la sesión Postgres en `Etc/UTC`. Por tanto la conversión al día local es de **dos pasos** —adjuntar UTC y luego pasar a Madrid—:

  ```sql
  -- CORRECTO (legacy UTC-midnight y nuevas local-midnight → día local intacto):
  (col AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Madrid')::date
  ```

  Un solo `col AT TIME ZONE 'Europe/Madrid'` **es incorrecto** para columnas *naive* (interpreta el valor como si ya fuera hora de Madrid y desplaza un día: p. ej. una fila local-midnight `2026-07-03 22:00` → `2026-07-03` en vez de `2026-07-04`). Validar siempre sobre una **copia** de la BD antes de aplicarlo. No bloquea el MVP mono-despliegue.

---

## IA y automatización

- Resúmenes IA de tareas, proyectos o actividad.
- Asistente contextual para consultas internas.
- NLU controlado para acciones frecuentes.
- Automatizaciones asistidas por IA.
- Registro de uso IA en `AiUsage`.
- Límites y trazabilidad de acciones sugeridas por IA.

---

## Notas

Este backlog no implica ejecución inmediata.

Las mejoras aquí registradas deberán convertirse en planes específicos antes de implementarse, respetando el flujo habitual:

```text
rama -> plan -> revisión -> cambios -> validación -> commit -> PR -> CI -> merge
```
