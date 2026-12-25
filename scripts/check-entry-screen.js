const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');

assert.match(html, /معًا\.\.\. نصنع مستقبلًا أفضل/, 'Entry screen must show the approved Arabic slogan exactly.');
assert.match(html, /class="entry-wordmark"[^>]*dir="ltr"[^>]*>[\s\S]*?<b>L<\/b>\s*<b>O<\/b>\s*<b>V<\/b>\s*<b>A<\/b>/, 'LOVA wordmark must be explicitly LTR and ordered L-O-V-A.');
assert.match(html, /id="entryCinema"/, 'Entry screen must exist in the app shell.');
assert.match(html, /id="skipIntro"/, 'Entry screen must retain an accessible skip control.');
assert.match(css, /\.entry-wordmark\s*\{[^}]*direction\s*:\s*ltr/s, 'Wordmark container must use LTR direction.');
assert.match(css, /\.entry-wordmark b:nth-child\(1\)[\s\S]*?animation-delay\s*:\s*\.15s[\s\S]*?\.entry-wordmark b:nth-child\(4\)[\s\S]*?animation-delay\s*:\s*1\.14s/, 'Letters must reveal sequentially from L to A.');
assert.match(css, /@keyframes lovaLetterReveal/, 'Letter reveal animation must be defined.');
assert.match(css, /prefers-reduced-motion\s*:\s*reduce[\s\S]*?\.entry-wordmark b[\s\S]*?animation\s*:\s*none/, 'Reduced-motion users must see the complete wordmark without animation.');

console.log('PASS: LOVA entry slogan, Arabic/English brand order, LTR wordmark, sequential reveal, skip control and reduced-motion fallback.');
