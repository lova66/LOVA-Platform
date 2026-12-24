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
    window.__lovaRasterDraws = 0;
    const originalDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
      if (source instanceof HTMLImageElement && source.src.startsWith('data:image/png;base64,')) {
        window.__lovaRasterDraws++;
      }
      return originalDrawImage.call(this, source, ...args);
    };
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
    return !!canvas && canvas.width > 0 && canvas.height > 0
      && (window.__lovaRasterDraws || 0) > 0;
  }, {}, { timeout: 10000 });
  const rasterDraws = await page.evaluate(() => window.__lovaRasterDraws || 0);
  assert(rasterDraws > 0, 'Workspace renderer must draw the restored Krita raster image');

  // Exercise every Architecture program route in the real browser, not only the Krita path.
  const architecturePrograms = [
    ['Blender', async () => page.getByRole('button', { name: 'إضافة للمشهد', exact: true }).click()],
    ['FreeCAD', async () => page.getByRole('button', { name: 'إنشاء Sketch', exact: true }).click()],
    ['BlenderBIM / Bonsai', async () => {
      await page.getByRole('button', { name: 'إضافة جدار', exact: true }).click();
      await page.getByRole('button', { name: 'إسناد بيانات BIM', exact: true }).click();
    }],
    ['LibreCAD', async () => {
      await page.locator('.arch-suite-panel textarea').fill('0\\nSECTION\\n2\\nENTITIES\\n0\\nLINE\\n10\\n1\\n20\\n2\\n11\\n5\\n21\\n6\\n0\\nENDSEC\\n0\\nEOF');
      await page.getByRole('button', { name: 'تحليل نص DXF', exact: true }).click();
      await page.getByText('استيراد 1 كيان LINE/CIRCLE.', { exact: true }).waitFor();
    }],
    ['OpenStudio', async () => {
      await page.getByRole('button', { name: 'حساب الطاقة السنوي', exact: true }).click();
      await page.getByRole('button', { name: 'تصدير التوزيع الشهري CSV', exact: true }).waitFor();
    }],
    ['That Open Engine', async () => {
      await page.locator('.arch-suite-panel input[type="file"]').setInputFiles({
        name: 'sample.ifc', mimeType: 'text/plain',
        buffer: Buffer.from("ISO-10303-21;\\nDATA;\\n#1=IFCWALL('wall-guid','Wall A',$,$,$,$,$,$,$);\\nENDSEC;\\nEND-ISO-10303-21;")
      });
      await page.getByRole('button', { name: 'تصدير فهرس IFC إلى CSV', exact: true }).waitFor();
    }],
    ['QGIS', async () => {
      await page.locator('.arch-suite-panel input[type="file"]').setInputFiles({
        name: 'site.geojson', mimeType: 'application/geo+json',
        buffer: Buffer.from(JSON.stringify({ type: 'FeatureCollection', features: [
          { type: 'Feature', properties: { name: 'Browser site' }, geometry: { type: 'Point', coordinates: [2, 48] } }
        ] }))
      });
      await page.getByRole('button', { name: 'تصدير GeoJSON', exact: true }).waitFor();
    }],
    ['IfcOpenShell', async () => {
      await page.locator('.arch-suite-panel textarea').fill("ISO-10303-21;\\nDATA;\\n#1=IFCWALL('wall-guid','Wall A',$,$,$,$,$,$,$);\\nENDSEC;\\nEND-ISO-10303-21;");
      await page.getByRole('button', { name: 'تحليل نص IFC', exact: true }).click();
      await page.getByRole('button', { name: 'إضافة فهرس IFC إلى المشروع', exact: true }).click();
    }],
    ['Inkscape', async () => page.getByRole('button', { name: 'إضافة شكل', exact: true }).click()],
    ['OpenSCAD', async () => {
      await page.locator('#lovaScadSource').fill('square([40, 30]); translate([50, 0]) { circle(r=10); }');
      await page.getByRole('button', { name: 'تشغيل الشيفرة ورسم النموذج', exact: true }).click();
      await page.getByText('نجح التشغيل: 2 شكل/أشكال ثنائية الأبعاد.', { exact: true }).waitFor();
    }],
    ['Krita', async () => {
      const canvas = page.locator('canvas[aria-label="لوحة الرسم النقطي"]');
      const rect = await canvas.boundingBox();
      assert(rect, 'Architecture Krita canvas must be visible');
      await page.mouse.move(rect.x + 60, rect.y + 60);
      await page.mouse.down();
      await page.mouse.move(rect.x + 110, rect.y + 90, { steps: 5 });
      await page.mouse.up();
      await page.getByRole('button', { name: 'حفظ الرسم داخل المشروع', exact: true }).click();
    }],
    ['Speckle', async () => page.getByRole('button', { name: 'تصدير حزمة النموذج', exact: true }).waitFor()]
  ];
  for (const [program, exercise] of architecturePrograms) {
    await page.locator('#programName').selectOption({ label: program });
    if (program === 'OpenSCAD') {
      await page.locator('.scad-workspace').waitFor({ state: 'visible' });
    } else {
      await page.locator('.arch-suite-panel').waitFor({ state: 'visible' });
    }
    await exercise();
  }
  await page.getByRole('button', { name: 'حفظ المشروع', exact: true }).click();
  await page.getByText('تم حفظ المشروع على هذا الجهاز', { exact: true }).waitFor();
  const architectureAcceptance = await page.evaluate(() => {
    const projects = JSON.parse(localStorage.getItem('lova-projects-v1') || '{}');
    const project = Object.values(projects).find(item => item.program === 'Speckle');
    return project ? { program: project.program, items: project.items.length, kinds: [...new Set(project.items.map(item => item.kind))] } : null;
  });
  assert(architectureAcceptance && architectureAcceptance.items >= 8,
    'Architecture browser acceptance must preserve native items created across program switches');
  console.log('PASS: Chromium mounted and exercised all 11 Architecture program routes; native items persisted across switches');

  assert.deepEqual(pageErrors, [], 'Browser page must not emit uncaught JavaScript errors');
  console.log('PASS: Chromium Krita brush input -> PNG project item -> local save -> reload -> restored workspace raster render');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
