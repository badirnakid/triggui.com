// 🗺️ prueba-mapa.mjs · lo que el sitio le anuncia a Google y lo que enseña de muestra, contra lo que hay (C284).
//   · Cada página con dirección oficial (canonical) está en sitemap.xml, con sus mismas gemelas por idioma; ninguna privada está.
//   · Kids está en el mapa: del 13 al 22 de diciembre de 2026 su página existía y el mapa no la decía.
//   · La muestra de la portada no trae un libro que no existe ni el nombre de una persona real.
// Uso: node scripts/prueba-mapa.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = f => readFileSync(join(R, f), 'utf8');
let n = 0; const ok = t => { n++; console.log('✔ ' + t); };

const alternas = s => [...s.matchAll(/<(?:xhtml:)?link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m => m[1] + ' ' + m[2]).sort().join('\n');
const mapa = new Map([...lee('sitemap.xml').matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => [/<loc>([^<]+)<\/loc>/.exec(m[1])[1], alternas(m[1])]));
const archivo = u => { const p = new URL(u).pathname.slice(1); return p === '' || p.endsWith('/') ? p + 'index.html' : p + '.html'; };
const paginas = []; (function anda(d) { for (const f of readdirSync(join(R, d))) { if (/^(\.|node_modules|scripts|api|vit)/.test(f)) continue; const r = d ? d + '/' + f : f; if (statSync(join(R, r)).isDirectory()) anda(r); else if (f.endsWith('.html')) paginas.push(r); } })('');

for (const u of mapa.keys()) assert.ok(existsSync(join(R, archivo(u))), `el mapa anuncia ${u} y no hay ${archivo(u)}`);
ok(`las ${mapa.size} direcciones del mapa existen`);

let publicas = 0;
for (const f of paginas) {
  const s = lee(f), oficial = /<link rel="canonical" href="([^"]+)"/.exec(s), privada = /<meta name="robots" content="noindex/.test(s);
  if (privada) { assert.ok(![...mapa.keys()].some(u => archivo(u) === f), `${f} es privada y está en el mapa`); continue; }
  if (!oficial) continue;
  publicas++; assert.equal(archivo(oficial[1]), f, `${f} dice que su dirección oficial es ${oficial[1]}`);
  assert.ok(mapa.has(oficial[1]), `${oficial[1]} no está en el mapa`); assert.equal(mapa.get(oficial[1]), alternas(s), `${f}: las gemelas del mapa no son las de la página`);
}
for (const u of ['https://triggui.com/', 'https://triggui.com/en/', 'https://triggui.com/kids/', 'https://triggui.com/en/kids/']) assert.ok(mapa.has(u), `falta ${u}`);
ok(`las ${publicas} páginas con dirección oficial están en el mapa con sus gemelas, y ninguna privada`);

const T = JSON.parse(lee('vitrina.json')).tarjetas;
for (const t of T) { assert.notEqual(t.es.url, 'https://app.triggui.com/t/ok/', '«Ok» no existe: es «El libro de Elon» (B230)'); for (const l of ['es', 'en']) if (t.thumb && t.thumb[l]) assert.ok(existsSync(join(R, t.thumb[l])), `falta ${t.thumb[l]}`); }
assert.equal(new Set(T.map(t => t.es.url)).size, T.length, 'hay una edición repetida en la muestra');
for (const f of ['index.html', 'en/index.html']) { const s = lee(f); assert.ok(!/esc\(c\.saludo\)/.test(s) && s.includes('"Hola, Ana"'), `${f}: la muestra saluda con el nombre de una persona real`); }
ok(`las ${T.length} ediciones de la muestra existen, sin repetir, y saludan a «Ana»`);

assert.match(lee('.vercelignore'), /^scripts\/$/m); ok('las pruebas y los guiones no se publican');
console.log(`Todo en verde: ${n} pruebas.`);
