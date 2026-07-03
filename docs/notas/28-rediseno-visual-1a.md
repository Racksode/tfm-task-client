# Nota 28 - Rediseño visual 1A: fuente, tokens y gráfica CSS

Decisiones técnicas del rediseño "Panel administrativo 1A" (plan 33) que conviene conocer para trabajos futuros de UI.

## Fuente vía next/font (self-hosted)

Plus Jakarta Sans se carga con `next/font/google` en `src/app/layout.tsx`. Next descarga la fuente **en build** y la sirve desde el propio dominio: no hay petición a Google Fonts en runtime (privacidad y sin FOUT). Al ser una fuente variable no hace falta declarar `weight`; cubre los pesos 400–800 del diseño. Se mantiene la variable `--font-sans`, así que ni `globals.css` ni ningún componente cambian.

## Tokens Tailwind v4 en lugar de colores hardcodeados

El mockup trae hex inline (`#0E1D33`, `#f6f8fa`, `#e8edf3`…). En vez de replicarlos con clases arbitrarias por componente, se tradujeron a los **tokens existentes** de `globals.css` (`--sidebar`, `--background`, `--border`, `--foreground`, `--muted-foreground`) convertidos a OKLCH. Ventajas: el cambio irradia a toda la app (shadcn consume esos tokens), el dark mode sigue teniendo un único punto de definición y un futuro re-branding vuelve a ser un diff de ~10 líneas. Los grises intermedios del sidebar del mockup (`#9fb0c9`, `#5b6b86`…) se resuelven con **opacidades** (`text-sidebar-foreground/60`, `/40`) para no multiplicar tokens.

Dato útil: el teal del diseño (`#0D9488`) ya era exactamente el `--primary` de la app (`oklch(0.6 0.118 184.704)`), por lo que botones, badges y acentos existentes encajaron sin tocar nada.

## Gráfica CSS pura vs. librería de charts

La gráfica de horas por semana son 8 `div` con `height: %` en un Server Component (`weekly-hours-chart.tsx`): cero JS en cliente, cero dependencias nuevas y accesible (`role="img"` + resumen en `aria-label`). Una librería (recharts, chart.js…) solo compensará si se necesitan tooltips, ejes o series múltiples; para ese futuro el punto de entrada es sustituir el componente, la query `getWeeklyHours` ya devuelve los datos agregados.

Las semanas se calculan **en UTC** (coherente con cómo se persiste `workDate`) y con numeración **ISO 8601** (algoritmo del jueves), reutilizando el mismo filtro de exclusión del cronómetro en curso que los KPIs y reportes.
