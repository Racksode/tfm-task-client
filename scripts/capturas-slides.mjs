import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE_URL = process.env.CAPTURAS_URL;
const ADMIN_EMAIL = process.env.CAPTURAS_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.CAPTURAS_ADMIN_PASSWORD;
const CLIENT_EMAIL = process.env.CAPTURAS_CLIENT_EMAIL;
const CLIENT_PASSWORD = process.env.CAPTURAS_CLIENT_PASSWORD;

if (!BASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD || !CLIENT_EMAIL || !CLIENT_PASSWORD) {
  console.error(
    "Faltan variables de entorno: CAPTURAS_URL, CAPTURAS_ADMIN_EMAIL, CAPTURAS_ADMIN_PASSWORD, CAPTURAS_CLIENT_EMAIL, CAPTURAS_CLIENT_PASSWORD",
  );
  process.exit(1);
}

const OUT_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "docs",
  "slides",
  "imagenes",
);

async function login(page, email, password) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 });
}

async function shoot(page, url, file, { waitFor } = {}) {
  await page.goto(`${BASE_URL}${url}`, { waitUntil: "networkidle" });
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, file) });
  console.log(`Capturada ${file}`);
}

async function clickFirstDetailLink(page, listUrl, hrefPrefix, { rowText } = {}) {
  await page.goto(`${BASE_URL}${listUrl}`, { waitUntil: "networkidle" });
  const links = page.locator(`a[href^="${hrefPrefix}"]:not([href$="/new"])`);
  const target = rowText
    ? page.locator("tr", { hasText: rowText }).locator(`a[href^="${hrefPrefix}"]`).first()
    : links.first();
  const href = await target.getAttribute("href");
  if (!href) throw new Error(`No se encontró ningún enlace de detalle en ${listUrl}`);
  await page.goto(`${BASE_URL}${href}`, { waitUntil: "networkidle" });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // --- Sesión ADMIN ---
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);

  await shoot(page, "/dashboard", "dashboard.png");

  await clickFirstDetailLink(page, "/projects", "/projects/", { rowText: "Proyecto 01" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "nucleo-funcional.png") });
  console.log("Capturada nucleo-funcional.png");

  await shoot(page, "/times", "tiempos.png");

  await clickFirstDetailLink(page, "/reports", "/reports/");
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "reportes-ia.png") });
  console.log("Capturada reportes-ia.png");

  await page.goto(`${BASE_URL}/assistant`, { waitUntil: "networkidle" });
  await page.fill(
    "#instruction",
    'Registra 1 hora y 30 minutos en la tarea "Tarea 01"',
  );
  await page.click('button[name="intent"][value="interpret"]');
  await page.waitForSelector("text=Propuesta del asistente", { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "asistente-ia.png") });
  console.log("Capturada asistente-ia.png (sin confirmar, no se registra nada)");
  // Descarta la propuesta para no dejar el AiUsage en estado GENERATED
  // huérfano en la auditoría cada vez que se regeneran las capturas.
  await page.click('button[name="intent"][value="discard"]');
  await page.waitForLoadState("networkidle");

  await context.close();

  // --- Sesión CLIENT ---
  const clientContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const clientPage = await clientContext.newPage();
  await login(clientPage, CLIENT_EMAIL, CLIENT_PASSWORD);
  await shoot(clientPage, "/portal", "portal-cliente.png");
  await clientContext.close();

  await browser.close();
  console.log("Capturas completadas en", OUT_DIR);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
