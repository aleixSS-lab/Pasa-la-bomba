'use strict';
// Prueba de los iconos animados de «Cómo se juega»: cada gadget de las listas tiene su animación,
// todas viven bajo prefers-reduced-motion: no-preference y los iconos son decorativos (alt="").
// Uso: node test/iconos-animados.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
// Sin \r: en Windows git puede dejar los archivos con CRLF y las búsquedas de abajo usan \n.
const css = fs.readFileSync(path.join(__dirname, '../public/css/style.css'), 'utf8').replace(/\r\n/g, '\n');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8').replace(/\r\n/g, '\n');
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
// Cada lista de «Cómo se juega» enseña solo los gadgets de su modo (sesión 45: la de Pasa la bomba tenía el imán).
const iconsOf = (id) => {
  const from = html.indexOf(`<ul id="${id}"`);
  const indent = html.slice(html.lastIndexOf('\n', from) + 1, from);   // la lista acaba en el </ul> con su misma sangría
  return (html.slice(from, html.indexOf(`\n${indent}</ul>`, from)).match(/data-icon="([a-z]+)"/g) || []).map((m) => m.slice(11, -1));
};
const bombIcons = iconsOf('how-bomb');
const coinIcons = iconsOf('how-coin');
for (const g of ['magnet', 'double']) assert.ok(!bombIcons.includes(g), `«${g}» es solo de Coin Rush y sale en Pasa la bomba`);
for (const g of ['lens', 'shield', 'clock', 'swap', 'fog']) assert.ok(!coinIcons.includes(g), `«${g}» es solo de Pasa la bomba y sale en Coin Rush`);
assert.ok(bombIcons.includes('lens') && coinIcons.includes('magnet'));
ok('«Cómo se juega» de cada modo enseña solo sus gadgets');
