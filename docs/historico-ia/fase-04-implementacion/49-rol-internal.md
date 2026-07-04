# Histórico IA - Redefinir el rol INTERNAL (solo reporta tiempos)

## Prompt enviado

> todo limpio y mergeado. pero analizando el tema de costes creo que un internal
> no debería poder ver reportes ni asistente ia, solo debería actualizar
> tiempos… Si definimos correctamente el rol de internal, es un trabajador de la
> empresa que reporta tiempos.

(Con dudas 1-5 sobre qué puede dar de alta/ver.)

## Investigación

Un agente Explore mapeó cómo se aplican los permisos por sección. Hallazgo clave:
los listados y detalles de clients/projects/tasks/**reports** solo tienen
`requireStaff()` (accesibles por URL aunque desaparezcan del menú); solo el
asistente tenía guard de `view`. Y confirmó que **registrar tiempo no depende**
de `can(view, projects/tasks)` (el formulario carga esos datos con Prisma
directo), así que restringir INTERNAL no rompe su función.

## Decisión (con el usuario, vía preguntas)

- Clientes: sin acceso. Proyectos y tareas: sin acceso (elige la tarea en el
  formulario). Reportes y asistente: bloqueados. Dashboard: recortado.
- Tiempos: sin cambios (view/create/update propios).

## Resultado

- **`permissions.ts`**: rama INTERNAL = dashboard(view) + times(view/create/
  update); resto false. Eliminado `BUSINESS_SECTIONS`.
- **`auth-guards.ts`**: `requireStaffView(section)` aplicado en los 8 listados/
  detalles de clients/projects/tasks/reports (bloqueo por URL, no solo menú).
- **Dashboard**: KPIs de proyectos/tareas sin enlace, card de reportes oculta,
  card de tareas en progreso sin enlaces; CTA del cronómetro → `/times/new`.
- **`times/[id]`**: enlaces a tarea/usuario en texto plano si el rol no ve esa
  sección.
- **ADR 0011** (supersede el alcance de INTERNAL en 0010) + plan 37 + v1.18.0.

### Añadidos en el mismo PR (petición del usuario)

- **Cronómetro para INTERNAL**: `src/app/times/start-timer.tsx` — control
  proyecto→tarea en `/times` que llama a `startTimer`; se detiene desde el
  indicador global (ya existente). INTERNAL recupera el cronómetro sin acceder
  al catálogo de tareas.
- **Dashboard "Tareas en progreso" filtrado**: ADMIN+ todas; INTERNAL solo las
  suyas (responsable o con tiempo). Filas enlazadas a la tarea. Para ello,
  INTERNAL gana **lectura del detalle de sus tareas** (`tasks/[id]` con guard de
  propiedad: responsable o con time entry). Revertidos a enlace los links a
  tarea que antes dejé en texto plano (ahora la tarea es accesible); "Usuario"/
  "Proyecto" siguen en texto plano donde el rol no ve esa sección.

## Validación

`typecheck`/`lint`/`build` en verde + verificación en dev con INTERNAL y ADMIN.

## PR

`feat: el rol INTERNAL queda restringido a registrar tiempos (v1.18.0)`.
