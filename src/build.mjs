// Build the site from src/: node src/build.mjs  ->  index.html, zh.html, sw.js in the repo root.
// English + Banana share one page (English hides Chinese at runtime); 中文 (zh.html) is the same app
// translated after minifying: i18n/zh.json maps English literals to Chinese, i18n/zh-raw.json holds
// the few code regions that differ (see tr.mjs). A literal with English words that is in neither table
// nor zh-keep.json is reported as untranslated.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const require = createRequire(process.env.TOOLS || new URL('../', import.meta.url).pathname); const esbuild = require('esbuild');
import { translate } from './tr.mjs';
const rd = f => fs.readFileSync(path.join(here, f), 'utf8');
const MODS = ['engine', 'rules', 'compat', 'store', 'timing', 'extras', 'app'];
const js = async s => (await esbuild.transform(s, { minifyWhitespace: true, minifySyntax: true, charset: 'utf8', target: 'es2020', legalComments: 'none' })).code.trim();
const css = async s => (await esbuild.transform(s, { loader: 'css', minify: true, charset: 'utf8' })).code.trim();
const Z = JSON.parse(rd('i18n/zh.json')), RAW = JSON.parse(rd('i18n/zh-raw.json')), KEEP = new Set(JSON.parse(rd('i18n/zh-keep.json')));
const VER = process.env.VER || new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const mods = {}; for (const m of MODS) mods[m] = await js(rd(`js/${m}.js`));
// untranslated check: English-looking literals with no table entry
const missing = new Set(), WORDS = /[A-Za-z]{2,}[^A-Za-z]+[A-Za-z]{2,}/;
const chk = (txt) => { if (WORDS.test(txt) && !(txt in Z.table) && !KEEP.has(txt) && !Object.values(Z.occurrences).some(o => txt in o)) missing.add(txt); };
const left = [], zmods = {}; for (const m of MODS) zmods[m] = translate(mods[m], m, Z, RAW, left);
// i18n/patches.json: small fixes to the built module text, {lang: {module: [[from, to], ...]}}, applied after
// translation so the token tables stay valid. Each "from" must occur exactly once.
const PATCH = JSON.parse(rd('i18n/patches.json'));
const patch = (M, lang) => { for (const [m, list] of Object.entries(PATCH[lang] || {})) for (const [a, b] of list) {
  const n = M[m].split(a).length - 1; if (n !== 1) throw new Error(`patch ${lang}/${m}: found ${n} times: ${a.slice(0, 80)}`); M[m] = M[m].replace(a, () => b); } };
patch(zmods, 'zh'); patch(mods, 'en');
const markup = rd('markup.html'), zmarkup = translate(markup, 'markup', Z, RAW, left); left.forEach(chk);
const fill = (mk, M) => MODS.reduce((s, m) => s.replace(`%%${m.toUpperCase()}%%`, () => '<script>' + M[m] + '</script>'), mk);
const mix = fill(markup, mods), zh = fill(zmarkup, zmods);
const page = rd('head.html') + '<style>' + await css(rd('css/reset.css')) + '</style><title>BaZi Profiles</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n</head><body>'
  + '<style>' + await css(rd('css/base.css')) + '</style><style>' + rd('css/fonts.css').replace(/\n/g, '') + await css(rd('css/almanac.css')) + '</style>\n'
  + '<script>' + rd('vendor/lunar.js') + '</script>\n<style>' + await css(rd('css/shell.css')) + '</style>\n' + rd('langpick.html')
  + '<template id="tpl-mix">' + mix + `</template>\n<template id="tpl-zh" data-src="zh.html?v=${VER}"></template>\n<script>` + await js(rd('js/shell.js')) + '</script>\n</body></html>';
const out = process.env.OUT || root;
fs.writeFileSync(path.join(out, 'index.html'), page); fs.writeFileSync(path.join(out, 'zh.html'), zh);
fs.writeFileSync(path.join(out, 'sw.js'), rd('sw.template.js').replace('%%VERSION%%', VER));
console.log(`built ${VER}: index.html ${page.length >> 10} KB, zh.html ${zh.length >> 10} KB; ${missing.size} untranslated`);
if (missing.size) { console.log([...missing].slice(0, 40).map(x => '  ' + x.slice(0, 120)).join('\n')); if (process.env.STRICT) process.exit(1); }
