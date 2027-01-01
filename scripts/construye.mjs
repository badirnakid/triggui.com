#!/usr/bin/env node
/* 🏗️ construye.mjs · Escribe la portada, Kids y Trigguift, en español y en inglés, desde una sola fuente (22 de diciembre de 2026):
 *   fuente/textos.mjs     todas las palabras
 *   fuente/legal.mjs      el aviso de privacidad y los términos
 *   fuente/plantilla.mjs  cómo se acomodan
 *   fuente/perdida.mjs    la página de una dirección que no existe (también la de la app: --app ../triggui-app/public/404.html)
 *   fuente/gift.mjs       Trigguift: sus palabras y cómo se acomodan
 *   fuente/lunes.mjs      la firma de correo y el calendario: la historia de cada lunes
 *   fuente/renglon.mjs    los renglones, cortados por sentido
 *   piezas.js             lo que se dibuja con cada libro (la usa también el teléfono de quien abre la página)
 *   scripts/tinta.py      los dibujitos en una sola tinta: se corre cuando una página o muestra.json traen uno nuevo (lo avisa prueba-sitio.mjs)
 *   libros.json           los libros con que se publicó: la copia de app.triggui.com/vitrina.json (--libros <archivo> la refresca)
 *   muestra.json          doce libros de los que abren los lunes, con sus páginas, para el teléfono: salen de app.triggui.com/paginas.json y lunes/paginas.json (--paginas <carpeta public de triggui-app> los refresca)
 * Uso: node scripts/construye.mjs [--libros ../triggui-app/public/vitrina.json] [--paginas ../triggui-app/public] [--revisa]
 *      --revisa no escribe: dice si lo publicado es lo que sale de la fuente (lo usa prueba-sitio.mjs). */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pagina, legal, RUTAS } from '../fuente/plantilla.mjs';
import { perdida } from '../fuente/perdida.mjs';
import { regalo } from '../fuente/gift.mjs';
import { muestra } from '../fuente/muestra.mjs';
import { paginaFirma, paginaCalendario, LUNES } from '../fuente/lunes.mjs';
import { sentido } from '../fuente/renglon.mjs';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), P = createRequire(import.meta.url)('../piezas.js');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };

if (arg('libros')) writeFileSync(join(R, 'libros.json'), readFileSync(arg('libros'), 'utf8'));
if (arg('paginas')) writeFileSync(join(R, 'muestra.json'), JSON.stringify(muestra(arg('paginas'))) + '\n');
const V = JSON.parse(readFileSync(join(R, 'libros.json'), 'utf8')), M = JSON.parse(readFileSync(join(R, 'muestra.json'), 'utf8')), distintas = [];
const PAGINAS = [['/privacy.html', () => legal('es')], ['/en/privacy.html', () => legal('en')], ['/404.html', () => perdida(V)], [RUTAS.gift.es + 'index.html', () => regalo('es')], [RUTAS.gift.en + 'index.html', () => regalo('en')],
  ...['es', 'en'].flatMap((l) => [[LUNES.firma[l] + 'index.html', () => paginaFirma(l)], [LUNES.calendario[l] + 'index.html', () => paginaCalendario(l)]])];
for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) PAGINAS.push([RUTAS[cat][lang] + 'index.html', () => pagina(cat, lang, V[cat], V.generado, P, M)]);
for (const [pag, hace] of PAGINAS) {
  const ruta = join(R, pag), html = sentido(hace(), /privacy/.test(pag)).replace(/\uFE0F/g, '');   // sin esa marca, el dibujito sale con la tinta de la casa (letra/tinta.woff2) y no con el emoji de cada teléfono
  if (process.argv.includes('--revisa')) { if (!existsSync(ruta) || readFileSync(ruta, 'utf8') !== html) distintas.push(pag); continue; }
  mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, html); console.log('🏗️ ' + pag + ' ' + Math.round(html.length / 1024) + ' KB');
}
if (arg('app')) { writeFileSync(arg('app'), perdida(V, 'https://triggui.com')); console.log('🏗️ ' + arg('app')); }
if (distintas.length) { console.error('🔴 no salen de la fuente: ' + distintas.join(', ') + '. Corre node scripts/construye.mjs'); process.exit(1); }
