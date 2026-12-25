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
  await page.locator('#projectName').fill('Architecture Acceptance');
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
  const expectDownload = async (label, filename) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#workbenchTools').getByRole('button', { name: label, exact: true }).click()
    ]);
    assert.equal(download.suggestedFilename(), filename,
      'Unexpected exported filename for ' + label);
    const downloadedPath = await download.path();
    assert(downloadedPath, 'Browser must produce a readable download for ' + filename);
    const bytes = await readFile(downloadedPath);
    assert(bytes.length > 0, 'Exported file must not be empty: ' + filename);
    const content = bytes.toString('utf8');
    if (filename.endsWith('.json')) {
      assert.doesNotThrow(() => JSON.parse(content), 'Export must be valid JSON: ' + filename);
    } else if (filename.endsWith('.geojson')) {
      const parsed = JSON.parse(content);
      assert.equal(parsed.type, 'FeatureCollection', 'GeoJSON export must be a FeatureCollection');
      assert(parsed.features.length > 0, 'GeoJSON export must contain at least one feature');
    } else if (filename.endsWith('.dxf')) {
      assert.match(content, /SECTION[\s\S]*ENTITIES[\s\S]*EOF/,
        'DXF export must contain an ENTITIES section and EOF');
    } else if (filename.endsWith('.obj')) {
      assert.match(content, /^# LOVA OBJ/m);
      assert.match(content, /^v /m, 'OBJ export must contain vertices');
      assert.match(content, /^f /m, 'OBJ export must contain faces');
    } else if (filename.endsWith('.svg')) {
      assert.match(content, /^<svg[\s>]/, 'SVG export must have an SVG root element');
    } else if (filename.endsWith('.scad')) {
      assert.match(content, /square\s*\(/, 'SCAD export must preserve source geometry');
      assert.match(content, /circle\s*\(/, 'SCAD export must preserve source geometry');
    } else if (filename.endsWith('.png')) {
      assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10],
        'PNG export must have a valid PNG signature');
    }
    return content;
  };
  const architecturePrograms = [
    ['Blender', async () => {
      const fields = page.locator('.arch-suite-panel input');
      await fields.nth(1).fill('3');
      await fields.nth(2).fill('4');
      await fields.nth(3).fill('5');
      await fields.nth(4).fill('2');
      await page.getByRole('button', { name: 'إضافة للمشهد', exact: true }).click();
      const obj = await expectDownload('تصدير OBJ', 'lova-scene.obj');
      const vertices = obj.split(/\r?\n/).filter(line => line.startsWith('v '));
      for (const vertex of ['v 2 3 4', 'v 4 3 4', 'v 4 5 4', 'v 2 5 4', 'v 2 3 6', 'v 4 3 6', 'v 4 5 6', 'v 2 5 6']) {
        assert(vertices.includes(vertex), 'Blender OBJ must preserve expected XYZ vertex ' + vertex + '; actual vertices: ' + vertices.join(' | '));
      }
      const faces = obj.split(/\r?\n/).filter(line => line.startsWith('f '));
      assert.equal(vertices.length, 8, 'Blender box OBJ must export eight corner vertices');
      assert.equal(faces.length, 6, 'Blender box OBJ must export six quad faces');
    }],
    ['FreeCAD', async () => {
      const fields = page.locator('.arch-suite-panel input');
      await fields.nth(0).fill('600');
      await fields.nth(1).fill('400');
      await fields.nth(2).fill('100');
      await fields.nth(3).fill('200');
      await page.getByRole('button', { name: 'إنشاء Sketch', exact: true }).click();
      await page.locator('.arch-suite-panel .arch-suite-status').filter({ hasText: 'تم إنشاء Sketch وحفظ أبعاده' }).waitFor();
      const dxf = await expectDownload('تصدير Sketch إلى DXF R12', 'lova-parametric-sketch.dxf');
      const lines = dxf.trim().split(/\r?\n/);
      const entities = [];
      let current = null;
      for (let i = 0; i + 1 < lines.length; i += 2) {
        const code = lines[i].trim(), value = lines[i + 1].trim();
        if (code === '0') {
          if (current) entities.push(current);
          current = { type: value, fields: {} };
        } else if (current) {
          current.fields[code] = value;
        }
      }
      if (current) entities.push(current);
      const exportedLines = entities.filter(entity => entity.type === 'LINE')
        .map(entity => ['10', '20', '11', '21'].map(code => Number(entity.fields[code])));
      assert.deepEqual(exportedLines, [
        [100, 200, 700, 200],
        [700, 200, 700, 600],
        [700, 600, 100, 600],
        [100, 600, 100, 200]
      ], 'FreeCAD DXF must preserve the 600×400 mm rectangle at origin 100,200');
    }],
    ['BlenderBIM / Bonsai', async () => {
      await page.getByRole('button', { name: 'إضافة جدار', exact: true }).click();
      await page.getByRole('button', { name: 'إسناد بيانات BIM', exact: true }).click();
      const bim = JSON.parse(await expectDownload('تصدير BIM JSON', 'lova-bim-data.json'));
      assert.equal(bim.schema, 'LOVA-BIM-JSON-1.0');
      assert(bim.elements.some(item => item.ifcType === 'IfcWall'
        && item.globalId.startsWith('LOVA-')
        && item.storey === 'Ground Floor'),
        'BIM JSON must preserve the assigned IFC type, GlobalId and storey');
    }],
    ['LibreCAD', async () => {
      await page.locator('.arch-suite-panel textarea').fill('0\nSECTION\n2\nENTITIES\n0\nLINE\n10\n1\n20\n2\n11\n5\n21\n6\n0\nENDSEC\n0\nEOF');
      await page.getByRole('button', { name: 'تحليل نص DXF', exact: true }).click();
      await page.getByText('استيراد 1 كيان LINE/CIRCLE.', { exact: true }).waitFor();
      const libreDxf = await expectDownload('تصدير DXF R12', 'lova-export.dxf');
      const librePairs = libreDxf.replace(/\r/g, '').trim().split('\n');
      const libreLines = [];
      for (let i = 0; i + 1 < librePairs.length; i += 2) {
        if (librePairs[i].trim() !== '0' || librePairs[i + 1].trim() !== 'LINE') continue;
        const fields = {};
        for (let j = i + 2; j + 1 < librePairs.length && librePairs[j].trim() !== '0'; j += 2) {
          fields[librePairs[j].trim()] = librePairs[j + 1].trim();
        }
        libreLines.push(['10', '20', '11', '21'].map(code => Number(fields[code])));
      }
      assert.equal(libreLines.filter(coords => JSON.stringify(coords) === JSON.stringify([1, 2, 5, 6])).length, 1,
        'LibreCAD DXF import/export must preserve the imported LINE coordinates exactly once');
    }],
    ['QGIS', async () => {
      await page.locator('.arch-suite-panel input[type="file"]').setInputFiles({
        name: 'site.geojson', mimeType: 'application/geo+json',
        buffer: Buffer.from(JSON.stringify({ type: 'FeatureCollection', features: [
          { type: 'Feature', properties: { name: 'Browser site' }, geometry: { type: 'Point', coordinates: [2, 48] } }
        ] }))
      });
      await page.getByText('المعالم: 1 · المعروض: 1', { exact: true }).waitFor();
      const geojson = JSON.parse(await expectDownload('تصدير GeoJSON', 'lova-qgis-layer.geojson'));
      assert.deepEqual(geojson.features[0].geometry.coordinates, [2, 48],
        'QGIS GeoJSON export must preserve the imported point coordinates');
      assert.equal(geojson.features[0].properties.name, 'Browser site',
        'QGIS GeoJSON export must preserve feature properties');
    }],
    ['IfcOpenShell', async () => {
      await page.locator('.arch-suite-panel textarea').fill("ISO-10303-21;\nDATA;\n#1=IFCWALL('wall-guid','Wall A',$,$,$,$,$,$,$);\nENDSEC;\nEND-ISO-10303-21;");
      await page.getByRole('button', { name: 'تحليل نص IFC', exact: true }).click();
      await page.getByRole('button', { name: 'إضافة فهرس IFC إلى المشروع', exact: true }).click();
      const ifcIndex = JSON.parse(await expectDownload('تصدير JSON', 'lova-ifc-index.json'));
      assert.equal(ifcIndex.schema, 'LOVA-IFC-INDEX-1.0');
      assert(ifcIndex.records.some(record => record.id === '1' && record.type === 'IFCWALL'
        && record.globalId === 'wall-guid' && record.name === 'Wall A'),
        'IFC JSON export must preserve the parsed IFC entity identity and name');
    }],
    ['Inkscape', async () => {
      await page.getByRole('button', { name: 'إضافة شكل', exact: true }).click();
      const svg = await expectDownload('تصدير SVG', 'lova-vector-art.svg');
      assert(svg.includes('<rect '), 'Inkscape SVG export must preserve the created rectangle');
    }],
    ['OpenSCAD', async () => {
      await page.locator('#lovaScadSource').fill('square([40, 30]); translate([50, 0]) { circle(r=10); }');
      await page.getByRole('button', { name: 'تشغيل الشيفرة ورسم النموذج', exact: true }).click();
      await page.getByText('نجح التشغيل: 2 شكل/أشكال ثنائية الأبعاد.', { exact: true }).waitFor();
      await expectDownload('تنزيل الشيفرة .scad', 'Architecture-Acceptance.scad');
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
      await expectDownload('تصدير PNG', 'lova-paint.png');
    }],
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
  // Verify the shared native Architecture plan engine, not just its program-specific panels.
  const coreArchitectureActions = [
    'إنشاء مخطط منزل نموذجي',
    'إضافة مساحة / غرفة',
    'إضافة جدار',
    'إضافة باب',
    'إضافة نافذة',
    'إضافة قياس',
    'إضافة شبكة محاور'
  ];
  for (const action of coreArchitectureActions) {
    await page.getByRole('button', { name: action, exact: true }).last().click();
  }
  await page.getByRole('button', { name: 'حفظ المشروع', exact: true }).click();
  await page.getByText('تم حفظ المشروع على هذا الجهاز', { exact: true }).waitFor();
  const architectureAcceptance = await page.evaluate(() => {
    const project = JSON.parse(localStorage.getItem('lova-project-v1') || 'null');
    return project ? {
      program: project.program,
      specialty: project.specialty,
      items: project.items.length,
      kinds: [...new Set(project.items.map(item => item.kind))]
    } : null;
  });
  assert(architectureAcceptance && architectureAcceptance.specialty === 'الهندسة المعمارية'
    && architectureAcceptance.items >= 8,
    'Architecture browser acceptance must preserve native items created across program switches: '
      + JSON.stringify(architectureAcceptance));
  const coreKinds = await page.evaluate(() => {
    const project = JSON.parse(localStorage.getItem('lova-project-v1') || 'null');
    return project ? [...new Set(project.items.map(item => item.kind))] : [];
  });
  for (const kind of ['arch-room', 'arch-wall', 'arch-door', 'arch-window', 'arch-dimension', 'arch-grid']) {
    assert(coreKinds.includes(kind), 'Core Architecture engine must save ' + kind + ' items');
  }
  const planGeometry = await page.evaluate(() => {
    const project = JSON.parse(localStorage.getItem('lova-project-v1') || 'null');
    return project ? project.items.filter(item => item.kind === 'arch-room')
      .map(({ name, x, y, w, h }) => ({ name, x, y, w, h })) : [];
  });
  const expectedRooms = [
    ['حدود المخطط · 14 × 10 م', 560, 400],
    ['معيشة · 4.75 × 2.75 م', 190, 110],
    ['غرفة نوم · 5.5 × 2.75 م', 220, 110],
    ['مطبخ · 4.75 × 3.25 م', 190, 130],
    ['حمام · 2.4 × 3.25 م', 96, 130],
    ['غرفة · 2.75 × 3.25 م', 110, 130]
  ];
  for (const [name, width, height] of expectedRooms) {
    const room = planGeometry.find(item => item.name === name);
    assert(room, 'Sample Architecture plan must include ' + name);
    assert.equal(room.w, width, 'Unexpected plan width for ' + name);
    assert.equal(room.h, height, 'Unexpected plan height for ' + name);
  }
  const boundary = planGeometry.find(item => item.name === 'حدود المخطط · 14 × 10 م');
  const sampleRoomNames = expectedRooms.slice(1).map(([name]) => name);
  const enclosedRooms = sampleRoomNames.map(name => planGeometry.find(item => item.name === name));
  for (const room of enclosedRooms) {
    assert(room.x >= boundary.x && room.y >= boundary.y,
      'Room must start inside the outer plan boundary: ' + room.name);
    assert(room.x + room.w <= boundary.x + boundary.w &&
      room.y + room.h <= boundary.y + boundary.h,
      'Room must end inside the outer plan boundary: ' + room.name);
  }
  for (let i = 0; i < enclosedRooms.length; i++) {
    for (let j = i + 1; j < enclosedRooms.length; j++) {
      const a = enclosedRooms[i], b = enclosedRooms[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x &&
        a.y < b.y + b.h && a.y + a.h > b.y;
      assert(!overlap, 'Sample rooms must not overlap: ' + a.name + ' / ' + b.name);
    }
  }
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#specialtyName').inputValue(), 'الهندسة المعمارية');
  assert.equal(await page.locator('#programName').inputValue(), 'Krita');
  await page.locator('#planCanvas').waitFor({ state: 'visible' });
  console.log('PASS: Chromium exercised all 9 catalogued program routes plus 7 core Architecture actions; project items persisted across switches and reload');

  assert.deepEqual(pageErrors, [], 'Browser page must not emit uncaught JavaScript errors');
  console.log('PASS: Chromium Krita brush input -> PNG project item -> local save -> reload -> restored workspace raster render');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
