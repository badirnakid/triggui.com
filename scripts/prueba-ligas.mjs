#!/usr/bin/env node
// Las ligas de Triggui, en vivo: recorre las páginas públicas del sitio y de Tu Espiral, y comprueba que cada liga conteste 200 y que
// cada «#» tenga su lugar en la página. Se corre después de publicar: node scripts/prueba-ligas.mjs
// Usa curl para salir por el mismo camino que lo demás. No escribe nada ni manda ningún formulario.
import { execFileSync } from 'node:child_process';

const PAGINAS = ['', 'en', 'kids', 'en/kids', 'privacy', 'en/privacy', 'trigguift', 'en/trigguift', 'firma', 'en/signature', 'calendario', 'en/calendar'].map(p => 'https://triggui.com/' + p)
  .concat(['https://app.triggui.com/', 'https://app.triggui.com/espiral/']);
const PERDIDA = 'https://triggui.com/una-pagina-que-no-existe';
const DE_FUERA = /^https:\/\/(buy\.stripe\.com|billing\.stripe\.com|apps\.apple\.com|play\.google\.com|www\.instagram\.com|trestme\.com)(\/|$)/;

const curl = (...a) => {
  try { return execFileSync('curl', ['-s', '-L', '--max-time', '25', ...a], { encoding: 'utf8', maxBuffer: 64e6 }); }
  catch (e) { return String(e.stdout || ''); }   // una página que contesta 200 y tarda en terminar (la de pago de Stripe) no es una liga rota
};
const codigo = u => curl('-o', '/dev/null', '-w', '%{http_code}', u);
const limpia = h => h.replace(/&amp;/g, '&').replace(/&#38;/g, '&').replace(/&quot;/g, '"');
const corta = u => u.replace(/((?:buy|billing)\.stripe\.com)\/.*/, '$1/…');

const ligas = new Map(), lugares = new Map();
let fallas = 0;
const mal = t => { fallas++; console.log('  ✘ ' + t); };

for (const p of PAGINAS.concat(PERDIDA)) {
  const html = curl(p), espera = p === PERDIDA ? '404' : '200', c = codigo(p);
  if (c !== espera) mal(`${p} contesta ${c}`);
  lugares.set(p, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
  for (const [, h] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(data|javascript|mailto|tel):/.test(h)) continue;
    if (/\$\{/.test(h)) continue;   // un molde de JavaScript, no una liga
    const u = new URL(limpia(h).replace(/^webcal:/, 'https:'), p).href;   // webcal: es la misma dirección, dicha para que la abra el calendario del teléfono
    if (!ligas.has(u)) ligas.set(u, p);
  }
}

const propias = [...new Set([...ligas.keys()].filter(u => new URL(u).hostname.endsWith('triggui.com')).map(u => u.split('#')[0]))];
const fuera = [...ligas.keys()].filter(u => DE_FUERA.test(u));
for (const u of propias.concat(fuera)) {
  const c = codigo(u);
  if (c === '429' && /^https:\/\/www\.instagram\.com\//.test(u)) { console.log('  · ' + u + ': Instagram no deja revisar a cada rato (429); se abre a mano'); continue; }   // «demasiadas consultas» no es una liga rota
  if (c !== '200' && u !== PERDIDA) mal(`${corta(u)} contesta ${c} (está en ${ligas.get(u) || ligas.get(u + '#')})`);
}
let anclas = 0;
for (const u of ligas.keys()) {
  const [pagina, lugar] = u.split('#');
  if (!lugar || !lugares.has(pagina)) continue;
  anclas++;
  if (!lugares.get(pagina).has(decodeURIComponent(lugar))) mal(`#${lugar} no tiene lugar en ${pagina}`);
}

console.log(fallas ? `FALLÓ: ${fallas}` : `Todo en verde: ${PAGINAS.length + 1} páginas, ${propias.length} ligas propias, ${fuera.length} de fuera y ${anclas} lugares.`);
process.exitCode = fallas ? 1 : 0;
