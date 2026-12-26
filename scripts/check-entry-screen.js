const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const redesign = fs.readFileSync('redesign.css', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const specialtySource = fs.readFileSync('specialties.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

const entry = fs.readFileSync('entry.html', 'utf8');

assert.match(entry, /class="entry-cinema" id="entryCinema"/, 'The logo must live on its own standalone entry page.');
assert.match(entry, /class="entry-logo"/, 'The standalone entry page must contain the complete LOVA logo.');
assert.match(entry, /class="entry-wordmark"[^>]*dir="ltr"[^>]*>[\\s\\S]*?<b>L<\\/b>\\s*<b>O<\\/b>\\s*<b>V<\\/b>\\s*<b>A<\\/b>/, 'LOVA wordmark must be LTR and ordered L-O-V-A.');
assert.match(entry, /معًا\\.\\.\\. نصنع مستقبلًا أفضل/, 'Entry page must show the approved Arabic slogan.');
assert.match(entry, /id="skipIntro"/, 'Standalone entry page must provide a skip control.');
assert.match(entry, /setTimeout\\(enter,7500\\)/, 'Standalone entry page must redirect within 7.5 seconds.');
assert.match(entry, /sessionStorage\\.setItem\\('lova-entry-passed','1'\\)/, 'Entry page must mark this tab as entered before redirecting.');
assert.match(html, /sessionStorage\\.getItem\\('lova-entry-passed'\\)/, 'Main app must check the entry completion marker.');
assert.match(html, /location\\.replace\\('\.\/entry\\.html'\\)/, 'A fresh tab must navigate to the standalone entry document first.');
assert.doesNotMatch(html, /entryCinema|entry-logo|entry-cinema|skipIntro/, 'The main application document must not contain the logo overlay.');
assert.doesNotMatch(html.match(/<header class="topbar">[\\s\\S]*?<\\/header>/)?.[0] || '', /entry-logo|entry-cinema|<svg|<img|class="brand"/, 'The large logo must not appear in the persistent header.');
assert.match(entry, /href="styles\\.css"/, 'Standalone entry page must load the LOVA identity styles.');
assert.match(html, /class="mobile-bottom-nav"/, 'Phones must have a dedicated bottom navigation bar.');
assert.match(html, /aria-label="التنقل الرئيسي"/, 'Desktop must retain its top navigation.');
assert.match(html, /data-page-link="workspace" href="#workspace"/, 'Mobile navigation must link to the real workspace section.');
assert.match(css, /header\\.topbar\\{display:none!important\\}/, 'Phone layout must replace the top header with bottom navigation.');
assert.match(css, /\\.mobile-bottom-nav\\{[\\s\\S]*?position:fixed/, 'Phone bottom navigation must stay fixed.');

assert.match(html, /class="hero" id="home"/, 'Homepage hero section must remain present.');
assert.match(html, /فكرتك تبدأ هنا،[\s\S]*?ومشروعك يكبر/, 'Homepage must use the concise project-first headline.');
assert.match(html, /href="#workspace"/, 'Primary homepage action must lead to the real workspace section.');
assert.match(html, /href="#specialties"/, 'Secondary homepage action must lead to the specialty directory.');
assert.doesNotMatch(html, /class="hero-highlights"/, 'Homepage must stay concise without the extra highlights row.');
assert.match(css, /\.hero-art-glass-one/, 'Homepage artwork must include the first glass layer.');
assert.match(css, /\.hero-art-glass-two/, 'Homepage artwork must include the second glass layer.');
assert.match(css, /@media\(max-width:850px\)[\s\S]*?\.hero\{[^}]*grid-template-columns:1fr/, 'Homepage hero must collapse to a single column on tablet/mobile.');
assert.match(css, /@media\(max-width:480px\)[\s\S]*?\.hero-art/, 'Homepage hero must include phone-specific sizing.');

assert.match(html, /href="#specialties">التخصصات/, 'Top navigation must link to the specialty directory.');
assert.match(html, /id="specialties"/, 'The dedicated specialty directory section must exist.');
assert.match(html, /id="specialtySearch"/, 'Specialty search input must exist.');
assert.match(html, /id="specialtyDirectoryGrid"/, 'Specialty cards must render into a dedicated grid.');
assert.match(app, /function initSpecialtyDirectory\(\)/, 'Specialty directory renderer must be implemented.');
assert.match(app, /setSpecialtyAndProgram\(specialty\.name,firstProgram\)/, 'Specialty card action must select a real catalog specialty and program.');
assert.match(app, /initCatalog\(\);initSpecialtyDirectory\(\);/, 'Specialty directory must initialize with the app.');
assert.match(specialtySource, /window\.LOVA_CATALOG\s*=\s*\[/, 'Specialty directory source of truth must be the existing LOVA catalog.');
assert.match(css, /\.specialty-directory-grid\{display:grid/, 'Specialty directory must have a responsive card grid.');
assert.match(css, /@media\(max-width:460px\)[\s\S]*?\.specialty-directory-grid/, 'Specialty cards must have phone layout rules.');

console.log('PASS: LOVA entry branding and responsive homepage hero structure, actions and glass layers.');

assert.match(html, /section\.hidden=!active/, 'Page router must hide every non-current page with the hidden attribute.');
assert.match(html, /data-page-link="workspace"/, 'Homepage primary action must switch to the workspace page.');
assert.match(html, /data-page-link="programs"/, 'Homepage programs action must switch to the programs page.');
assert.match(html, /محركات نصممها ونطورها داخل LOVA|محرك نصممه ونطوره داخل LOVA/, 'Programs page must state that engines are built internally.');
assert.match(app, /function initProgramDirectory\(\)/, 'A dedicated internal program catalogue renderer must exist.');
assert.match(app, /الوظائف والقدرات الحالية وحدود المحرك/, 'Program cards must explain capabilities, not only names.');
assert.match(sw, /lova-static-v80/, 'Service worker cache version must be bumped to refresh existing clients.');

assert.doesNotMatch(html, /id="ownerToggle"|لوحة إدارة الأسعار/, 'Owner controls must not be exposed in the public navigation.');
assert.match(html, /id="ownerPanel" hidden/, 'Owner panel must remain hidden from ordinary visitors.');
assert.doesNotMatch(app, /\$\('ownerToggle'\)\.onclick/, 'Public users must not have a shortcut that opens owner settings.');

assert.match(html, /href="redesign\.css"/, 'The redesigned interface stylesheet must be loaded.');
assert.match(sw, /redesign\.css/, 'The redesigned interface stylesheet must be precached.');
assert.match(css, /mobile-bottom-nav/, 'Responsive mobile navigation styles must exist.');
console.log('PASS: redesigned LOVA visual system is loaded and cached.');


assert.match(redesign, /@media\(max-width:850px\)[\s\S]*?header\.topbar\{display:none!important\}/, 'Phone breakpoint must hide desktop header.');
assert.match(redesign, /@media\(max-width:850px\)[\s\S]*?\.mobile-bottom-nav\{display:grid!important/, 'Phone breakpoint must show the fixed bottom navigation.');
assert.match(redesign, /@media\(min-width:851px\)[\s\S]*?\.mobile-bottom-nav\{display:none!important/, 'Desktop breakpoint must hide the mobile navigation.');
assert.match(redesign, /@media\(max-width:560px\)[\s\S]*?\.project-bar\{grid-template-columns:minmax\(0,1fr\)\}/, 'Project controls must stack on narrow phones.');
assert.doesNotMatch(fs.readFileSync('styles.css','utf8'), /@import\s+url\(/, 'Core interface must not block on third-party font downloads.');
console.log('PASS: responsive navigation, narrow-phone layout and offline font independence.');

assert.doesNotMatch(css, /^500;600;700&display=swap'\);/m, 'Stylesheet must not contain a broken font-import fragment.');
assert.match(css, /font-family:[^;]*Noto Sans Arabic/, 'Core UI must keep a local Arabic-capable font fallback.');
assert.match(app, /new ResizeObserver\(\(\)=>resize\(\)\)/, 'Canvas must resize when its layout container changes, including device rotation.');
console.log('PASS: stylesheet cleanup, Arabic font fallback and responsive canvas observer.');
