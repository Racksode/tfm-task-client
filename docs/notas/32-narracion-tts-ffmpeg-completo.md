# Explicación formativa: narración sincronizada del vídeo de demo con TTS y ffmpeg completo

## 1. Qué se ha hecho

Se ha añadido narración en español al vídeo de demo de la defensa ([docs/notas/31](31-video-demo-automatizado-playwright.md)), sincronizada al instante real de cada paso (no a una duración total aproximada):

1. Un guion por pasos: `scripts/narracion/guion.json`, una lista de segmentos `{id, part, caption, narracion}` — un segmento por cada subtítulo que aparece en el vídeo.
2. `scripts/narracion/generar-audio.mjs`: convierte cada segmento a audio individual con [`edge-tts`](https://pypi.org/project/edge-tts/) (voz `es-ES-AlvaroNeural`) y mide su duración exacta con `ffmpeg`, guardando el resultado en `scripts/narracion/duraciones.json`.
3. `scripts/video-demo-tfm.mjs` lee esas duraciones y las usa como tiempo mínimo de permanencia en pantalla de cada paso (para que la narración nunca quede cortada), y registra el instante real en que aparece cada subtítulo en `scripts/narracion/timeline-*.json`.
4. `scripts/narracion/montar-video-final.mjs`: coloca cada frase de audio exactamente en su instante real (filtro `adelay` de ffmpeg, uno por segmento, mezclados con `amix`), la mezcla con el vídeo mudo correspondiente, y une las dos partes (ADMIN y CLIENTE) en un único MP4 (H.264 + AAC) con el demuxer `concat` de ffmpeg.

Resultado: `docs/video/demo-tfm.mp4`, un único fichero de ~2 min 37 s, narrado y sincronizado, listo para la defensa.

## 2. Por qué

Un primer intento (documentado inicialmente en esta misma nota, ya superado) generaba una narración continua por parte del vídeo y ajustaba su velocidad global para que la duración total encajara aproximadamente con la del vídeo. Funcionaba, pero el resultado tenía un desfase perceptible paso a paso, porque no había ninguna relación real entre "cuándo se dice cada frase" y "cuándo ocurre esa acción en pantalla" — solo se cuadraba la duración total. El enfoque actual sincroniza cada frase a su instante real, medido durante la propia grabación.

## 3. Qué archivos o conceptos intervienen

- **`edge-tts`**: instalado con `pip install --user edge-tts`. Servicio de voces neuronales de Microsoft Edge, gratuito y sin API key. Requiere Python (ya presente en el sistema).
- **`ffmpeg` completo**: instalado con `winget install Gyan.FFmpeg` (build "full"), a nivel de sistema — **no** es una dependencia del proyecto ni se instala vía `npm`. Necesario porque el `ffmpeg` que trae Playwright (usado en la nota 30) es una build mínima sin codificadores H.264/AAC ni demuxer/filtro de concatenación.
- `scripts/narracion/guion.json`: guion editable como texto/JSON; cambiar una frase implica volver a generar su audio y remontar el vídeo.
- `scripts/narracion/generar-audio.mjs` → `audio/*.mp3` + `duraciones.json`.
- `scripts/video-demo-tfm.mjs` → `timeline-admin.json` / `timeline-cliente.json` (instantes reales, se generan en cada grabación).
- `scripts/narracion/montar-video-final.mjs` → `docs/video/demo-tfm.mp4`.

## 4. Qué implicaciones tiene para el proyecto

- Ni `edge-tts` ni el `ffmpeg` completo son dependencias del repositorio (no están en `package.json`): son herramientas instaladas en la máquina de quien genera el vídeo. Regenerarlo en otro equipo requiere instalarlas primero (comandos en el punto 3).
- **Orden obligatorio para regenerar el vídeo desde cero:**
  1. `node scripts/narracion/generar-audio.mjs` (si cambió el guion).
  2. `node scripts/video-demo-tfm.mjs` (graba de nuevo con datos nuevos en la demo; ver nota 31). **Este paso es siempre necesario** en un checkout nuevo: los `.webm` no están versionados (nota 31), así que `montar-video-final.mjs` no tiene nada que montar sin haber grabado antes.
  3. `node scripts/narracion/montar-video-final.mjs` (usa el `timeline-*.json` recién generado). Si faltan los `.webm`, el script falla con un mensaje explícito señalando el paso 2.
     Reutilizar un `timeline-*.json` antiguo con un vídeo `.webm` nuevo (o viceversa) desincroniza el resultado.
- El `ffmpeg` que trae Playwright sigue sin poder unir vídeos ni codificar H.264 — con el `ffmpeg` completo ya instalado en el sistema esto deja de ser una limitación para cualquier otro uso futuro en el proyecto.

## 5. Qué queda sin implementar

- No se ha automatizado la instalación de `edge-tts`/`ffmpeg` en otros equipos (son pasos manuales, documentados aquí).
- El guion (`guion.json`) está escrito a mano siguiendo el orden de `video-demo-tfm.mjs`; si se añaden o reordenan pasos en el script de grabación, hay que mantener el guion en sincronía manualmente (mismos `id`).
