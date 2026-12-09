'use strict';
// Prueba de los idiomas del cliente (public/js/i18n.js), sin navegador:
// mismas claves y mismos marcadores {variable} en todos los idiomas, claves usadas por el HTML y el JS que existen,
// elección del idioma (guardado, navegador, por defecto) y cambio de idioma (lang, almacenamiento, evento).
// Uso: npm test (se ejecuta después de test/ajustes.js) o node test/idiomas.js

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ok = (text) => console.log(`  ✓ ${text}`);
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));   // los objetos del contexto aislado tienen otro prototipo

// i18n.js se carga en un contexto aislado, con un navegador falso que se puede cambiar de una prueba a otra.
function load({ saved = null, languages = [], language, throwing = false } = {}) {
  const calls = { stored: {}, events: [], lang: null, title: null };
  const sandbox = {
    console,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    navigator: { languages, language },
    localStorage: {
      getItem: (k) => { if (throwing) throw new Error('sin almacenamiento'); return saved; },
      setItem: (k, v) => { if (throwing) throw new Error('sin almacenamiento'); calls.stored[k] = v; },
    },
    document: {
      documentElement: { set lang(v) { calls.lang = v; } },
      set title(v) { calls.title = v; },
      querySelectorAll: () => [],
      dispatchEvent: (e) => { calls.events.push(e); },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(read('public/js/i18n.js').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), sandbox);
  return { sandbox, calls };
}

console.log('G) Idiomas (cliente)');

const { sandbox } = load();
const I18N = sandbox.I18N;
const langs = Object.keys(I18N);
assert.deepStrictEqual(langs.sort(), ['ca', 'en', 'es']);
assert.deepStrictEqual(Object.keys(plain(sandbox.LANG_NAMES)).sort(), langs);
ok(`hay tres idiomas (${langs.join(', ')}) y cada uno tiene su nombre en su lengua`);

// Mismas claves en todos los idiomas.
const base = Object.keys(I18N.es);
for (const lang of langs) {
  const keys = Object.keys(I18N[lang]);
  assert.deepStrictEqual(base.filter((k) => !keys.includes(k)), [], `faltan claves en «${lang}»`);
  assert.deepStrictEqual(keys.filter((k) => !base.includes(k)), [], `sobran claves en «${lang}»`);
  for (const key of keys) assert.ok(typeof I18N[lang][key] === 'string' && I18N[lang][key].trim(), `«${lang}.${key}» está vacía`);
}
ok(`los tres idiomas tienen exactamente las mismas ${base.length} claves, todas con texto`);

// Mismos marcadores {variable} (como lista ordenada: si en un idioma sale dos veces, en los demás también).
const markers = (text) => (text.match(/\{\w+\}/g) || []).sort();
for (const key of base) {
  for (const lang of langs) {
    assert.deepStrictEqual(markers(I18N[lang][key]), markers(I18N.es[key]), `«${lang}.${key}»: marcadores distintos a los de «es»`);
  }
}
ok('los tres idiomas llevan los mismos marcadores {variable} en cada texto');

// Llaves sueltas: un marcador mal escrito («{n») no se sustituiría nunca.
for (const lang of langs) {
  for (const key of base) {
    assert.ok(!/\{(?!\w+\})|(?<!\{\w{0,40})\}/.test(I18N[lang][key].replace(/\{\w+\}/g, '')), `«${lang}.${key}»: llave suelta`);
  }
}
ok('no hay llaves sueltas en ningún texto');

// Todas las claves que usan el HTML y el JS existen (las dinámicas, con ${...}, se quedan fuera).
const used = new Set();
const html = read('public/index.html');
for (const m of html.matchAll(/data-i18n(?:-label)?="([\w]+)"/g)) used.add(m[1]);
for (const file of ['main.js', 'game.js', 'settings.js']) {
  for (const m of read(`public/js/${file}`).matchAll(/\bt\(\s*'([\w]+)'/g)) used.add(m[1]);
}
assert.ok(used.size > 150);
assert.deepStrictEqual([...used].filter((k) => !(k in I18N.es)), [], 'claves usadas que no existen');
ok(`las ${used.size} claves usadas en index.html, main.js, game.js y settings.js existen`);

// El selector de la portada ofrece exactamente los idiomas que hay, cada uno con su atributo lang.
const options = [...html.matchAll(/<option value="(\w+)" lang="(\w+)">([^<]+)<\/option>/g)].filter((m) => langs.includes(m[1]));
assert.deepStrictEqual(options.map((m) => m[1]).sort(), langs);
for (const [, value, lang, label] of options) {
  assert.strictEqual(lang, value);
  assert.strictEqual(label, sandbox.LANG_NAMES[value]);
}
assert.ok(/<label for="lang">/.test(html) && /<select id="lang">/.test(html));
ok('el selector de idioma de index.html tiene una opción por idioma, con su lang y su nombre, y una etiqueta');

// Elección del idioma al cargar.
const pick = (opts) => load(opts).sandbox.currentLang;
assert.strictEqual(pick({}), 'es');
assert.strictEqual(pick({ language: 'ca-ES' }), 'ca');
assert.strictEqual(pick({ language: 'en-GB' }), 'en');
assert.strictEqual(pick({ language: 'es-MX' }), 'es');
assert.strictEqual(pick({ language: 'fr-FR' }), 'es');
assert.strictEqual(pick({ languages: ['fr-FR', 'ca', 'en'], language: 'fr-FR' }), 'ca');
assert.strictEqual(pick({ saved: 'en', language: 'ca' }), 'en');
assert.strictEqual(pick({ saved: 'fr', language: 'ca' }), 'ca');
assert.strictEqual(pick({ saved: '__proto__', language: 'en' }), 'en');
assert.strictEqual(pick({ throwing: true, language: 'ca' }), 'ca');
ok('idioma inicial: el guardado; si no, el del navegador (es, ca o en); si no, castellano; sin almacenamiento no falla');

// t(): idioma actual, variables y respaldo en castellano.
const ca = load({ language: 'ca' }).sandbox;
assert.strictEqual(ca.t('host'), 'màster');
assert.strictEqual(ca.t('bomb_other', { name: 'Ona', n: 3 }), 'Ona té la bomba · 3 s');
assert.strictEqual(ca.t('clave_que_no_existe'), 'clave_que_no_existe');
delete ca.I18N.ca.host;
assert.strictEqual(ca.t('host'), 'máster');
ok('t() traduce, sustituye variables y, si falta una clave, usa el castellano (y si no, la propia clave)');

// setLang(): cambia lang y título, guarda, avisa con un evento y rechaza idiomas que no existen.
const sw = load({ language: 'es' });
assert.strictEqual(sw.sandbox.setLang('en'), true);
assert.strictEqual(sw.sandbox.currentLang, 'en');
assert.strictEqual(sw.calls.lang, 'en');
assert.strictEqual(sw.calls.title, 'Pass the Bomb');
assert.strictEqual(sw.calls.stored['bomba-idioma'], 'en');
assert.strictEqual(sw.calls.events.length, 1);
assert.deepStrictEqual([sw.calls.events[0].type, sw.calls.events[0].detail.lang], ['langchange', 'en']);
for (const bad of ['fr', '', null, undefined, 3, '__proto__', 'constructor']) {
  assert.strictEqual(sw.sandbox.setLang(bad), false, String(bad));
}
assert.strictEqual(sw.sandbox.currentLang, 'en');
assert.strictEqual(sw.calls.events.length, 1);
const noStore = load({ throwing: true });
assert.strictEqual(noStore.sandbox.setLang('ca'), true);
assert.strictEqual(noStore.sandbox.currentLang, 'ca');
ok('setLang(): cambia el idioma, el atributo lang y el título, lo guarda y emite «langchange»; rechaza idiomas que no existen; sin almacenamiento sigue valiendo');

console.log('Idiomas: todo correcto');
