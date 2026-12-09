'use strict';
// Prueba de los iconos animados de «Cómo se juega»: cada gadget de las listas tiene su animación,
// todas viven bajo prefers-reduced-motion: no-preference y los iconos son decorativos (alt="").
// Uso: node test/iconos-animados.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const css = fs.readFileSync(path.join(__dirname, '../public/css/style.css'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const ok = (t) => console.log(`  ✓ ${t}`);
console.log('H) Iconos animados de «Cómo se juega»');
const start = css.indexOf('@media (prefers-reduced-motion: no-preference) {\n  .how .legend img');
assert.ok(start > 0, 'falta el bloque de animaciones');
const block = css.slice(start, css.indexOf('}\n@keyframes how-trap', start));
for (const g of ['trap', 'gum', 'boost', 'lens', 'magnet', 'ice', 'shield', 'clock']) {
  assert.ok(block.includes(`img[data-icon="${g}"] { animation-name: how-${g}`), `sin animación para ${g}`);
  assert.ok(css.includes(`@keyframes how-${g} `), `sin @keyframes how-${g}`);
}
ok('los 8 gadgets tienen animación, dentro de prefers-reduced-motion: no-preference');
const imgs = html.match(/<img data-icon="[a-z]+"[^>]*>/g) || [];
assert.ok(imgs.length >= 13 && imgs.every((i) => i.includes('alt=""')));
ok('todos los iconos de las leyendas son decorativos (alt="")');
