# Explicación formativa: vídeo de demo de la defensa generado con Playwright

## 1. Qué se ha hecho

Se ha creado un script (`scripts/video-demo-tfm.mjs`, reutilizando Playwright, ya incorporado en [docs/notas/30](30-capturas-automatizadas-slides-playwright.md)) que graba en vídeo el flujo de demo recomendado para la defensa ([docs/00-vision-y-alcance.md §15](../00-vision-y-alcance.md)): crear un cliente, un proyecto y dos tareas, aplicar una tarifa, usar el cronómetro start/stop (incluyendo el auto-stop al iniciar una segunda tarea), registrar tiempo manual, generar un reporte y su resumen con IA, crear un usuario CLIENT y consultar el resultado desde el portal de cliente.

El script inyecta en cada página un cursor visual y una barra de subtítulos con el paso actual. La grabación en sí no lleva audio (Playwright no genera voz); la narración se añade después con un TTS, sincronizada con precisión al instante real de cada paso — documentado en detalle en [docs/notas/32](32-narracion-tts-ffmpeg-completo.md). El resultado final es **un único vídeo**: `docs/video/demo-tfm.mp4`.

## 2. Por qué

Se pidió un vídeo de demo aparte de las slides. Grabar la interacción real con la app (en vez de generar un vídeo sintético) es más defendible y consistente con el enfoque ya adoptado para las capturas de las slides.

## 3. Qué archivos o conceptos intervienen

- `scripts/video-demo-tfm.mjs`: usa `context.recordVideo` de Playwright (formato WebM/VP8) y `context.addInitScript` para inyectar el cursor/subtítulos.
  - El texto y el ritmo de cada subtítulo vienen de `scripts/narracion/guion.json` (ver nota 32): cada paso permanece en pantalla como mínimo lo que dura su frase de narración (medida de antemano), para que la narración nunca quede cortada.
  - Registra en `scripts/narracion/timeline-admin.json` / `timeline-cliente.json` el instante real (en milisegundos, no estimado) en que aparece cada subtítulo — es lo que permite sincronizar el audio con precisión después.
  - Cada entidad de la demo (cliente, proyecto, tareas, tarifa, usuario) lleva un sufijo de fecha+hora+segundos en el nombre/email. Es necesario para que cada grabación cree entidades **nuevas**: si reutilizara las de una grabación anterior (como hacía una versión previa de este script), los subtítulos de creación no llegarían a dispararse y el vídeo saltaría en silencio sobre esos pasos.
- `docs/video/demo-tfm-1-admin.webm` / `demo-tfm-2-cliente.webm`: grabación muda de cada parte. **No se versionan en git** (no están en el repositorio, solo existen en local tras ejecutar `video-demo-tfm.mjs`): son binarios grandes y regenerarlos es tan sencillo como volver a grabar. Si se necesita retocar solo el guion de narración sin volver a grabar, hay que conservarlos manualmente fuera del repo antes de hacer limpieza local.
- `docs/video/demo-tfm.mp4`: entregable final (sí versionado), con narración y las dos partes ya unidas.
- Datos creados en la demo pública (Vercel + Supabase) en cada ejecución: un cliente «Cliente Demo Vídeo (fecha hora)», su proyecto, dos tareas, una tarifa, un tiempo registrado, un reporte y un usuario CLIENT — **quedan de forma permanente** en esa base de datos compartida. Cada regrabación añade un juego nuevo (ver punto 5).

## 4. Qué implicaciones tiene para el proyecto

- Los datos de ejemplo creados quedan visibles en la demo pública para cualquiera con la URL, igual que ya ocurría con los datos usados en las capturas de las slides.
- Regrabar el vídeo (`node scripts/video-demo-tfm.mjs`) crea siempre un juego de datos nuevo y sobrescribe los `.webm`; después hay que regenerar el audio y volver a montar el vídeo final (pasos documentados en la nota 32), porque el `timeline-*.json` de la grabación anterior deja de corresponder al vídeo nuevo.

## 5. Qué queda sin implementar

- No se ha limpiado la demo pública de los distintos juegos de datos («Cliente Demo Vídeo (...)») generados durante las pruebas de este script a lo largo de la sesión, ni un pequeño registro de tarifa sobrante («Tarifa Debug», de una sesión de depuración anterior). Es inocuo (son datos de ejemplo, no reales) pero conviene borrarlos a mano desde `/clients` y `/rates` antes de la defensa si se quiere una demo más limpia.
- El script no borra los datos que crea: no hay una función de "reset" de la demo.
