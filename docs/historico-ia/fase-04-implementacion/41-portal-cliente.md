# Histórico IA - Portal de cliente

## Prompt enviado

> vamos a por el plan del portal del cliente

(Tras cerrar los fixes de revisión v1.11.1–1.11.4 y preguntar "¿por dónde seguimos?";
el portal era el punto 1 de la hoja de ruta anotada en `docs/estado-proyecto.md`.)

## Plan propuesto

Plan `docs/planes/30-portal-cliente.md`: guard `requireClient`, shell ligero
`PortalShell`, `/portal` con proyectos/tareas visibles + horas y reportes
visibles, `/portal/reports/[id]` con el `aiSummary`. Tres dudas planteadas al
usuario: coste visible o no, doble flag de visibilidad, tiempos individuales o
agregados.

## Revisión humana

Aprobado ("adelante") con las tres propuestas del agente:

1. **Sin coste (€)** en el portal (interno, RN-17): solo horas.
2. **Doble flag**: tarea visible solo si su proyecto también lo es.
3. **Horas agregadas por tarea** (los `TimeEntry` no tienen flag de visibilidad
   y sus descripciones son notas internas), excluyendo el cronómetro en curso.

## Resultado

- **`requireClient()`** en `src/lib/auth-guards.ts`, simétrico a `requireStaff`.
- **`PortalShell`** (`src/components/layout/portal-shell.tsx`): cabecera clara con
  marca + "Área de cliente" + nombre de empresa + `UserMenu`; footer con versión.
  Sin menú lateral (a `CLIENT` el `Nav` interno le quedaría vacío por `can()`).
- **`/portal`** (`src/app/portal/page.tsx`): consultas acotadas a
  `session.user.clientId`; proyectos `visibleToClient` con tareas
  `visibleToClient` (estado + horas sumando `durationMinutes`, sin cronómetro en
  curso); reportes visibles (periodo, proyecto, horas, enlace). Estados vacíos
  informativos y aviso si el usuario no tiene `clientId` vinculado.
- **`/portal/reports/[id]`**: `findFirst` con `id + clientId + visibleToClient`
  → `notFound()` si no procede (RN-02). Muestra periodo, horas y `aiSummary`;
  nunca `functionalSummary` ni coste (RN-17).
- `permissions.ts` sin cambios; sin migración.
- `docs/11-pantallas-y-navegacion.md` y `docs/10-casos-de-uso.md` (CU-11)
  actualizados a Implementado. Versión bump a **1.12.0**.

## Pendiente

- **Dashboard** (`/dashboard`), siguiente bloque de la hoja de ruta.
- Total por proyecto, PoC de lenguaje natural, Opción C (tarifas por horario) y
  export PDF, por detrás.

## Validación

`npm run typecheck`, `npm run lint`, `npm run build` en verde; rutas del portal
registradas en el build.
