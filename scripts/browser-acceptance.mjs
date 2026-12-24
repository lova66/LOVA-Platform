import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const relative = normalize(pathname === '/' ? 'index.html' : pathname.slice(1));
    if (relative.startsWith('..')) throw new Error('Invalid path');
    const file = join(root, relative);
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

let browser;
try {
  await new Promise(resolve => server.listen(4173, '127.0.0.1', resolve));
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.locator('#skipIntro').click();
  await page.locator('#specialtyName').selectOption({ label: 'الهندسة المعمارية' });
  await page.locator('#programName').selectOption({ label: 'Krita' });

  const paintCanvas = page.locator('canvas[aria-label="لوحة الرسم النقطي"]');
  await paintCanvas.waitFor({ state: 'visible' });
  const bounds = await paintCanvas.boundingBox();
  assert(bounds && bounds.width > 100 && bounds.height > 100, 'Krita drawing canvas must have a usable browser viewport');
  const start = { x: bounds.x + bounds.width * 0.18, y: bounds.y + bounds.height * 0.2 };
  const end = { x: bounds.x + bounds.width * 0.38, y: bounds.y + bounds.height * 0.34 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await page.mouse.up();

  await page.getByRole('button', { name: 'حفظ الرسم داخل المشروع', exact: true }).click();
  await page.getByRole('button', { name: 'حفظ المشروع', exact: true }).click();
  await page.getByText('تم حفظ المشروع على هذا الجهاز', { exact: true }).waitFor();
  const saved = await page.evaluate(() => {
    const projects = JSON.parse(localStorage.getItem('lova-projects-v1') || '{}');
    return Object.values(projects).find(project => project.program === 'Krita');
  });
  assert(saved, 'Project must be saved in the browser project collection');
  assert.equal(saved.specialty, 'الهندسة المعمارية');
  assert.equal(saved.items.length, 1, 'Saved project must contain the Krita raster item');
  assert.equal(saved.items[0].kind, 'krita-raster');
  assert.match(saved.items[0].raster, /^data:image\/png;base64,/);

  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#programName').waitFor();
  assert.equal(await page.locator('#specialtyName').inputValue(), 'الهندسة المعمارية');
  assert.equal(await page.locator('#programName').inputValue(), 'Krita');
  await page.locator('canvas[aria-label="لوحة الرسم النقطي"]').waitFor({ state: 'visible' });

  const workspaceCanvas = page.locator('#planCanvas');
  await workspaceCanvas.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#planCanvas');
    if (!canvas || !canvas.width || !canvas.height) return false;
    const ctx = canvas.getContext('2d');
    const scale = canvas.width / Math.max(1, canvas.clientWidth);
    const x0 = Math.floor(40 * scale), y0 = Math.floor(40 * scale);
    const x1 = Math.min(canvas.width, Math.floor(490 * scale));
    const y1 = Math.min(canvas.height, Math.floor(320 * scale));
    const pixels = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let dark = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] < 70 && pixels[i + 1] < 90 && pixels[i + 2] < 70 && pixels[i + 3] > 0) dark++;
      if (dark > 10) return true;
    }
    return false;
  }, { timeout: 10000 });
  assert.deepEqual(pageErrors, [], 'Browser page must not emit uncaught JavaScript errors');
  console.log('PASS: Chromium Krita brush input -> PNG project item -> local save -> reload -> restored workspace raster render');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
