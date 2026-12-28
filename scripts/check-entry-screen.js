const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const redesign = fs.readFileSync('redesign.css', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const specialtySource = fs.readFileSync('specialties.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

const entry = fs.readFileSync('entry.html', 'utf8');

assert(entry.includes('class="entry-cinema" id="entryCinema"'), 'The logo must live on its own standalone entry page.');
assert(entry.includes('class="entry-logo" src="icons/lova-symbol.svg"'), 'The standalone entry page must use the approved lightbulb logo.');
assert(entry.includes('class="entry-wordmark" dir="ltr"'), 'LOVA wordmark must be explicitly LTR.');
assert(entry.includes('class="entry-wordmark" dir="ltr" lang="en">Lova</span>'), 'Lova wordmark must be explicitly LTR and use the approved script name.');
assert(entry.includes('منصة وتطبيق لإنشاء المشاريع الجامعية والمهنية'), 'Entry page must show the approved Arabic product descriptor.');
assert(entry.includes('Platform &amp; app for university and professional projects'), 'Entry page must show the approved English descriptor.');
assert(entry.includes('منصة وتطبيق لإنشاء المشاريع الجامعية والمهنية'), 'Entry page must show the approved Arabic descriptor.');
assert(entry.includes('id="skipIntro"'), 'Standalone entry page must provide a skip control.');
assert(entry.includes('window.setTimeout(enter,7500)'), 'Standalone entry page must redirect within 7.5 seconds.');
assert(entry.includes("sessionStorage.setItem('lova-entry-passed','1')"), 'Entry page must mark this tab as entered before redirecting.');
assert(html.includes("sessionStorage.getItem('lova-entry-passed')") && html.includes("get('lova-entry-passed')==='1'"), 'Main app must check the entry completion marker.');
assert(html.includes("location.replace('./entry.html')"), 'A fresh tab must navigate to the standalone entry document first.');
assert(!/entryCinema|entry-logo|entry-cinema|skipIntro/.test(html), 'The main application document must not contain the logo overlay.');
const header = html.split('<header class="topbar">')[1]?.split('</header>')[0] || '';
assert(!/entry-logo|entry-cinema|<svg|<img|class="brand"/.test(header), 'The large logo must not appear in the persistent header.');
assert(entry.includes('href="styles.css"'), 'Standalone entry page must load the LOVA identity styles.');
assert(html.includes('class="mobile-bottom-nav"'), 'Phones must have a dedicated bottom navigation bar.');
assert(html.includes('aria-label="التنقل الرئيسي"'), 'Desktop must retain its top navigation.');
assert(html.includes('data-page-link="workspace" href="#workspace"'), 'Mobile navigation must link to the real workspace section.');
assert(css.includes('mobile-bottom-nav'), 'Responsive mobile navigation styles must exist.');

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
assert.match(sw, /lova-static-v101/, 'Service worker cache version must be bumped to refresh existing clients.');
for(const asset of ['hydrology-core.js','open-channel-core.js','water-network-core.js','wastewater-core.js','beam-analysis-core.js','concrete-design-core.js','steel-design-core.js','foundation-design-core.js','building-envelope-core.js','condensation-risk-core.js','solar-shading-core.js','infiltration-core.js','room-acoustics-core.js','sound-insulation-core.js','room-modes-core.js','noise-control-core.js'])assert(sw.includes('./engines/'+asset),'Offline cache must include '+asset);

assert.doesNotMatch(html, /id="ownerToggle"|لوحة إدارة الأسعار/, 'Owner controls must not be exposed in the public navigation.');
assert.match(html, /id="ownerPanel" hidden/, 'Owner panel must remain hidden from ordinary visitors.');
assert.doesNotMatch(app, /\$\('ownerToggle'\)\.onclick/, 'Public users must not have a shortcut that opens owner settings.');

assert.match(html, /href="redesign\.css"/, 'The redesigned interface stylesheet must be loaded.');
assert.match(sw, /redesign\.css/, 'The redesigned interface stylesheet must be precached.');
assert.match(sw, /icons\/lova-symbol\.svg/, 'The shared Lova logo symbol must be precached for offline entry and app views.');
assert.match(html, /lova-brand-inline/, 'The homepage must use the shared Lova brand lockup.');
assert.match(html, /منصة وتطبيق لإنشاء المشاريع الجامعية والمهنية/, 'The footer must carry the approved bilingual brand descriptor.');
assert.match(redesign, /#3F4A22[\s\S]*?#E4761F[\s\S]*?#F6F1E6/, 'The exact approved Lova palette must be defined.');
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
