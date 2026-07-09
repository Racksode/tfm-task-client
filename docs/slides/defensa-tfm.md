---
marp: true
theme: tfm
paginate: true
html: true
footer: 'TFM · CRM operativo con IA'
---

<!--
Cómo exportar (desde la raíz del repo):
  npx @marp-team/marp-cli docs/slides/defensa-tfm.md --theme docs/slides/theme.css --allow-local-files --pdf
  npx @marp-team/marp-cli docs/slides/defensa-tfm.md --theme docs/slides/theme.css --allow-local-files --pptx
El flag --allow-local-files es imprescindible: las slides referencian imágenes
locales (docs/slides/imagenes/*.png) y Marp las bloquea por seguridad si no
se indica explícitamente.
Vista previa en vivo mientras se edita:
  npx @marp-team/marp-cli docs/slides/defensa-tfm.md --theme docs/slides/theme.css --allow-local-files --preview
Regenerar las capturas de docs/slides/imagenes/: ver docs/notas/30-capturas-automatizadas-slides-playwright.md
-->

<!-- _class: title -->
<!-- _paginate: false -->
<!-- _footer: '' -->

# CRM operativo con IA
## Gestión de clientes, tareas, tiempos y reportes

Trabajo Final de Máster
**Oscar Ferrer Alguacil** · **Máster en Desarrollo con IA** · **09/07/2026**

---

# El problema

Profesionales, autónomos y pequeñas consultoras gestionan clientes y trabajos con herramientas desconectadas entre sí:

- Hojas de cálculo, email, WhatsApp, notas sueltas
- Herramientas de tareas y control horario sin integrar
- Facturación separada de la gestión del trabajo

**Consecuencias**: pérdida de información, falta de trazabilidad, dificultad para justificar horas y escasa transparencia con el cliente.

---

# Objetivo del TFM

> MVP funcional de un CRM operativo para gestión de clientes, proyectos, tareas y tiempos, con generación de reportes asistida por IA.

- Centralizar la gestión del trabajo diario con clientes
- Automatizar el registro de tiempos y el cálculo de costes
- Facilitar la comunicación con el cliente mediante reportes generados con IA

---

# Alcance del MVP

- Gestión de **clientes, proyectos y tareas**
- Registro de tiempos: **manual + cronómetro start/stop**
- **Tarifas** y cálculo de costes
- **Reportes** de actividad con resumen generado por IA
- **Portal de cliente** (solo lectura)
- **Asistente IA**: prueba conceptual en lenguaje natural

---

# Fuera de alcance (líneas futuras del SaaS)

- Integración con Holded / facturación propia
- App móvil y de escritorio nativas
- Multiempresa SaaS avanzado
- Automatizaciones e integraciones externas (WhatsApp, email, agentes...)

> Decisión deliberada: mejor un MVP pequeño, completo y defendible que un producto grande e incompleto.

---

# Arquitectura técnica

- **Next.js** (App Router) + **TypeScript**
- **Prisma** + **PostgreSQL**
- **Auth.js** — login propio, sesión JWT
- **Tailwind CSS** + **shadcn/ui**
- **IA**: API de Claude (Anthropic), integración enchufable con fallback simulado sin API key
- Despliegue de demo: **Vercel + Supabase**

---

# Roles y permisos

- Jerarquía: `SUPERADMIN > ADMIN > INTERNAL > CLIENT`
- **INTERNAL**: trabajador — solo reporta sus tiempos
- **ADMIN+**: gestiona clientes, proyectos, tarifas y costes
- **CLIENT**: acceso de solo lectura a su información
- Permisos verificados en cada acción del servidor, no solo en la interfaz

---

# Núcleo funcional: Cliente → Proyecto → Tarea

![Detalle de proyecto con cliente, tareas y tiempos vinculados](imagenes/nucleo-funcional.png)

- Jerarquía clara: cada tarea pertenece a un proyecto, cada proyecto a un cliente
- Estados de tarea: pendiente, en curso, pausada, finalizada, descartada
- Visibilidad configurable por tarea/proyecto para el cliente

---

# Control de tiempos

![Listado de tiempos con registro manual y cronómetro](imagenes/tiempos.png)

- Registro **manual** (por duración o por inicio/fin)
- **Cronómetro start/stop**: un único cronómetro activo por usuario (detiene automáticamente el anterior)
- Selector en cascada proyecto → tarea

---

# Tarifas y coste

- Modelo de tarifas por ámbito: **sistema / cliente / proyecto**
- Tarifa por defecto aplicada según la jerarquía más específica
- Coste **calculado y congelado** como snapshot en cada registro de tiempo
- Importes (€) visibles solo para **ADMIN+**

---

# Reportes con IA

![Detalle de reporte con resumen generado por IA](imagenes/reportes-ia.png)

- Agregación automática de horas y coste por cliente/proyecto/periodo
- Resumen profesional generado con IA a partir de las notas internas
- Flujo de estado: borrador → generado → revisado

---

# Asistente IA — lenguaje natural

![Propuesta del asistente IA generada a partir de una instrucción](imagenes/asistente-ia.png)

- La IA interpreta la instrucción en lenguaje natural y propone una acción estructurada
- El usuario **revisa y confirma** antes de que se ejecute
- Prueba conceptual: valida el potencial de los agentes IA como interfaz futura

---

# Portal de cliente

![Portal de cliente con proyectos, tareas y reportes visibles](imagenes/portal-cliente.png)

- Acceso de solo lectura a sus proyectos y tareas visibles
- Consulta de reportes generados (horas, sin coste en €)
- Mejora la transparencia hacia el cliente

---

# Dashboard operativo

![Dashboard con KPIs del mes y gráfica de horas semanales](imagenes/dashboard.png)

- KPIs del mes: horas, coste estimado, proyectos activos, tareas abiertas
- Tendencia frente al mes anterior
- Cronómetro en curso y reportes recientes

---

# Estado actual del proyecto

- **Versión 1.18.0** — MVP cerrado, pulido y defendible
- Los módulos funcionales previstos, implementados y operativos
- Desplegado en Vercel + Supabase para la demo de defensa
- Hoja de ruta funcional completa; solo quedan mejoras no bloqueantes

---

# Líneas futuras (evolución SaaS)

- Integración real con Holded / facturación propia
- Ampliación de la IA: clasificación de tareas, detección de desviaciones tiempo estimado/real
- Notificaciones, buscador, modo oscuro
- Multiempresa y planes de suscripción

---

<!-- _class: closing -->
<!-- _paginate: false -->
<!-- _footer: '' -->

# Gracias

## Preguntas

**https://github.com/Racksode/tfm-task-client · oferrer@virtualenjoy.com**
