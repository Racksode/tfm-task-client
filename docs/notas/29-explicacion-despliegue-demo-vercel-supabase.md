# Explicación formativa: despliegue de demo con Vercel y Supabase

## 1. Qué se ha hecho

Se ha definido y documentado ([docs/08-despliegue.md](../08-despliegue.md)) un despliegue de **demo temporal** del MVP en Vercel (Next.js) + Supabase (PostgreSQL gestionado), para poder presentarlo online en la defensa del TFM.

## 2. Por qué

El MVP quedó cerrado y pulido en v1.18.0, y `docs/08-despliegue.md` seguía vacío ("documento pendiente de desarrollo"). Según el criterio ya fijado en [docs/notas/09-planificacion-skills-ci-cd.md](09-planificacion-skills-ci-cd.md), el momento adecuado para abordar el despliegue es "después de disponer de login y de los módulos de clientes, proyectos, tareas y tiempos" — condición ya cumplida.

El usuario dispone de un VPS en Arsys, pero va a cambiarlo de servidor en breve. Desplegar ahí sería trabajo desechable. Se decide por tanto:

- **Ahora**: Vercel + Supabase, solo para tener una URL pública estable con la que presentar el proyecto.
- **Más adelante**: cuando el proyecto esté acabado de verdad y exista el nuevo servidor de producción, se decidirá y documentará el despliegue definitivo (posiblemente en ese VPS, con Docker Compose como en local). Esa es una línea futura del SaaS, no se planifica en esta nota ni en esta tarea.

También se decide **no** automatizar el despliegue (sin GitHub Actions ni CD por push), coherente con la propia nota 09: automatizar antes de haber probado el despliegue a mano aumenta el riesgo de publicar algo roto sin darse cuenta.

## 3. Qué archivos o conceptos intervienen

- `docs/08-despliegue.md`: guía operativa paso a paso (crear proyecto en Supabase, aplicar migraciones con `prisma migrate deploy`, crear el primer usuario con `npm run bootstrap:first-user`, crear el proyecto en Vercel y sus variables de entorno, verificación).
- No se ha tocado ningún fichero de código de la aplicación: `src/lib/prisma.ts` (adaptador `@prisma/adapter-pg`) y `src/auth.ts` (NextAuth v5) ya son compatibles con Vercel y con el *connection pooler* de Supabase sin cambios.
- Variables de entorno nuevas a nivel de infraestructura (no de código): `DATABASE_URL` de Supabase (cadena con pooler para runtime, cadena directa solo para migraciones) y un `AUTH_SECRET` propio de este entorno, distinto del de `.env` local.

## 4. Qué implicaciones tiene para el proyecto

- Existe una URL de demo pública para la defensa del TFM, separada del entorno local de desarrollo.
- El entorno de demo depende de los planes gratuitos de Vercel y Supabase: Supabase puede pausar el proyecto tras inactividad prolongada, conviene comprobarlo antes de una presentación.
- Si se activa `ANTHROPIC_API_KEY` en este entorno público, cualquier visitante con acceso a la URL podría generar llamadas reales a la API de Claude; se deja como decisión explícita a tomar antes de publicar (por defecto, modo simulado sin coste).

## 5. Qué queda sin implementar

- El despliegue de **producción real** del futuro SaaS (servidor definitivo, dominio propio, CI/CD si procede) queda explícitamente fuera de esta tarea. Se abordará como tarea aparte cuando el proyecto esté acabado y se disponga del nuevo servidor.
- No se ha creado ningún pipeline de CI/CD para desplegar automáticamente; el despliegue en Vercel es manual (o vía su integración estándar con el push a `main`, sin pasos añadidos por este proyecto).
