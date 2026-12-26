const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const redesign = fs.readFileSync('redesign.css', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const specialtySource = fs.readFileSync('specialties.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

assert.match(html, /معًا\.\.\. نصنع مستقبلًا أفضل/, 'Entry screen must show the approved Arabic slogan exactly.');
assert.match(html, /class="entry-wordmark"[^>]*dir="ltr"[^>]*>[\s\S]*?<b>L<\/b>\s*<b>O<\/b>\s*<b>V<\/b>\s*<b>A<\/b>/, 'LOVA wordmark must be explicitly LTR and ordered L-O-V-A.');
assert.match(html, /id="entryCinema"/, 'Entry screen must exist in the app shell.');
assert.match(html, /class="entry-logo"/, 'The full LOVA logo must remain on the entry screen.');
assert.doesNotMatch(html, /<a class="brand"/, 'The logo/brand must not remain in the persistent header.');
assert.match(html, /class="mobile-bottom-nav"/, 'Phones must have a dedicated bottom navigation bar.');
assert.match(html, /aria-label="التنقل الرئيسي"/, 'Desktop must retain its top navigation.');
assert.match(html, /data-page-link="workspace" href="#workspace"/, 'Mobile navigation must link to the real workspace section.');
assert.match(css, /header\.topbar\{display:none!important\}/, 'Phone layout must replace the top header with bottom navigation.');
assert.match(css, /\.mobile-bottom-nav\{[\s\S]*?position:fixed/, 'Phone bottom navigation must stay fixed.');

assert.match(html, /id="skipIntro"/, 'Entry screen must retain an accessible skip control.');
assert.match(html, /setTimeout\(dismiss,7500\)/, 'Entry screen must have an independent failsafe that starts dismissal within 7.5 seconds, even if app.js does not initialize.');
assert.match(html, /intro\.remove\(\)/, 'Independent entry failsafe must remove the logo overlay from the document.');
assert.match(app, /window\.setTimeout\(close, 8000\)/, 'Entry screen must auto-dismiss within the 10-second maximum.');
assert.match(app, /intro\.remove\(\)/, 'Entry screen must be removed from the document after it closes.');
assert.match(app, /if \(closed \|\| !intro\.isConnected\) return/, 'Entry screen dismissal must be idempotent and ignore an overlay already removed by the independent failsafe.');
assert.doesNotMatch(html.match(/<header class="topbar">[\s\S]*?<\/header>/)?.[0] || '', /entry-logo|entry-cinema|<svg|<img|class="brand"/, 'The large logo must not appear in the persistent header.');
assert.match(css, /\.entry-wordmark\s*\{[^}]*direction\s*:\s*ltr/s, 'Wordmark container must use LTR direction.');
assert.match(css, /\.entry-wordmark b:nth-child\(1\)[\s\S]*?animation-delay\s*:\s*\.15s[\s\S]*?\.entry-wordmark b:nth-child\(4\)[\s\S]*?animation-delay\s*:\s*1\.14s/, 'Letters must reveal sequentially from L to A.');
assert.match(css, /@keyframes lovaLetterReveal/, 'Letter reveal animation must be defined.');
assert.match(css, /prefers-reduced-motion\s*:\s*reduce[\s\S]*?\.entry-wordmark b[\s\S]*?animation\s*:\s*none/, 'Reduced-motion users must see the complete wordmark without animation.');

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
assert.match(sw, /lova-static-v78/, 'Service worker cache version must be bumped to refresh existing clients.');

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
