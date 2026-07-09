# Explicación formativa: capturas automatizadas para las slides con Playwright

## 1. Qué se ha hecho

Se ha añadido **Playwright** (`playwright`, devDependency) y un script (`scripts/capturas-slides.mjs`) que automatiza la captura de pantallas reales de la aplicación para incrustarlas en las slides de defensa del TFM (`docs/slides/defensa-tfm.md`).

El script abre un navegador Chromium headless, hace login contra una URL indicada por variable de entorno (la demo de Vercel + Supabase), navega a las pantallas clave (`/dashboard`, `/projects/[id]`, `/times`, `/reports/[id]`, `/assistant`, `/portal`) y guarda cada captura en `docs/slides/imagenes/`. En el Asistente IA rellena una instrucción de ejemplo y espera la propuesta generada, pero **no confirma la acción**, para no escribir datos reales.

## 2. Por qué

Las slides necesitaban capturas reales de la interfaz en vez de placeholders. Automatizarlo con Playwright evita depender de capturas manuales cada vez que cambie el diseño y deja un script reutilizable para regenerarlas.

## 3. Qué archivos o conceptos intervienen

- `package.json` / `package-lock.json`: nueva devDependency `playwright` (+ navegador Chromium descargado localmente por `npx playwright install chromium`, fuera del repo).
- `scripts/capturas-slides.mjs`: script de captura, fuera de `src/` (herramienta de documentación, no código de la app).
- `docs/slides/imagenes/*.png`: capturas generadas, referenciadas desde `docs/slides/defensa-tfm.md`.
- `docs/slides/theme.css`: reglas añadidas para que las capturas encajen dentro del área de cada slide (`section img`, márgenes de listas).
- Variables de entorno del script (`CAPTURAS_URL`, `CAPTURAS_ADMIN_EMAIL`, `CAPTURAS_ADMIN_PASSWORD`, `CAPTURAS_CLIENT_EMAIL`, `CAPTURAS_CLIENT_PASSWORD`): se pasan en la línea de comandos al ejecutar el script, no se guardan en ningún fichero del repo.

## 4. Qué implicaciones tiene para el proyecto

- Playwright queda como dependencia de desarrollo permanente, solo usada para este script; no forma parte del código de producción ni se ejecuta en CI.
- Las capturas se generaron contra la demo pública de Vercel + Supabase (`docs/08-despliegue.md`), con los usuarios de prueba ya existentes (ADMIN y CLIENT), sin tocar la base de datos local.
- Si cambia el diseño de la interfaz o los datos de la demo, basta con volver a ejecutar `node scripts/capturas-slides.mjs` (con las variables de entorno indicadas) para regenerar las capturas.
- El comando para exportar las slides a PDF/PPTX está documentado como comentario al inicio de `docs/slides/defensa-tfm.md`.

## 5. Qué queda sin implementar

- No se ha integrado en ningún flujo de CI/CD ni se ejecuta automáticamente: es una herramienta manual bajo demanda para preparar material de la defensa.
- No cubre todas las pantallas de la aplicación, solo las señaladas como relevantes en las slides.
