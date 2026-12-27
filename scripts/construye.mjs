#!/usr/bin/env node
/* 🏗️ construye.mjs · Escribe la portada, Kids y Trigguift, en español y en inglés, desde una sola fuente (22 de diciembre de 2026):
 *   fuente/textos.mjs     todas las palabras
 *   fuente/legal.mjs      el aviso de privacidad y los términos
 *   fuente/plantilla.mjs  cómo se acomodan
 *   fuente/perdida.mjs    la página de una dirección que no existe (también la de la app: --app ../triggui-app/public/404.html)
 *   fuente/gift.mjs       Trigguift: sus palabras y cómo se acomodan
 *   piezas.js             lo que se dibuja con cada libro (la usa también el teléfono de quien abre la página)
 *   libros.json           los libros con que se publicó: la copia de app.triggui.com/vitrina.json (--libros <archivo> la refresca)
 *   preguntas.json        las preguntas de los lunes: la copia de app.triggui.com/puertas-sitio.json (--preguntas <archivo> la refresca, y con ella las otras tres)
 *   preguntas-en.json     las mismas en inglés: la copia de app.triggui.com/puertas-sitio-en.json
 *   preguntas-kids.json   las de Kids, y preguntas-kids-en.json en inglés: las copias de app.triggui.com/puertas-sitio-kids.json y puertas-sitio-kids-en.json
 *   api/wa.js             los botones del chat: los mismos que manda WhatsApp
 * Uso: node scripts/construye.mjs [--libros ../triggui-app/public/vitrina.json] [--preguntas ../triggui-app/public/puertas-sitio.json] [--revisa]
 *      --revisa no escribe: dice si lo publicado es lo que sale de la fuente (lo usa prueba-sitio.mjs). */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pagina, legal, RUTAS } from '../fuente/plantilla.mjs';
import { perdida } from '../fuente/perdida.mjs';
import { regalo } from '../fuente/gift.mjs';
import { TOQUES } from '../api/wa.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), P = createRequire(import.meta.url)('../piezas.js');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };

if (arg('libros')) writeFileSync(join(R, 'libros.json'), readFileSync(arg('libros'), 'utf8'));
if (arg('preguntas')) for (const cual of ['', '-en', '-kids', '-kids-en']) writeFileSync(join(R, 'preguntas' + cual + '.json'), readFileSync(arg('preguntas').replace(/(\.json)$/, cual + '$1'), 'utf8'));
const V = JSON.parse(readFileSync(join(R, 'libros.json'), 'utf8')), S = Object.fromEntries([['adultos', ''], ['kids', '-kids']].map(([cat, k]) => [cat, Object.fromEntries([['es', ''], ['en', '-en']].map(([lang, en]) => [lang, JSON.parse(readFileSync(join(R, 'preguntas' + k + en + '.json'), 'utf8'))]))])), distintas = [];
const PAGINAS = [['/privacy.html', () => legal('es')], ['/en/privacy.html', () => legal('en')], ['/404.html', () => perdida(V)], [RUTAS.gift.es + 'index.html', () => regalo('es')], [RUTAS.gift.en + 'index.html', () => regalo('en')]];
for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) PAGINAS.push([RUTAS[cat][lang] + 'index.html', () => pagina(cat, lang, V[cat], V.generado, P, TOQUES, S)]);
for (const [pag, hace] of PAGINAS) {
  const ruta = join(R, pag), html = hace();
  if (process.argv.includes('--revisa')) { if (!existsSync(ruta) || readFileSync(ruta, 'utf8') !== html) distintas.push(pag); continue; }
  mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, html); console.log('🏗️ ' + pag + ' ' + Math.round(html.length / 1024) + ' KB');
}
if (arg('app')) { writeFileSync(arg('app'), perdida(V, 'https://triggui.com')); console.log('🏗️ ' + arg('app')); }
if (distintas.length) { console.error('🔴 no salen de la fuente: ' + distintas.join(', ') + '. Corre node scripts/construye.mjs'); process.exit(1); }
