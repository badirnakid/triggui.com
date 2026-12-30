// 📖 muestra.mjs · Los doce libros del teléfono de la portada y los doce de Kids: los que mejor empiezan los lunes (triggui-app, scripts/hojas/lunes.txt), con lo que el teléfono necesita. Sale a muestra.json con
// node scripts/construye.mjs --paginas <carpeta public de triggui-app>.
import { readFileSync } from 'node:fs'; import { join } from 'node:path'; import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import L from '../api/_dibujo.js'; import { junta, talla } from '../api/_renglon.js';
if (!GlobalFonts.has('Linea') && !GlobalFonts.registerFromPath(new URL('../api/_letras/playfair-500.ttf', import.meta.url).pathname, 'Linea')) throw new Error('No cargó la letra de las páginas');
const g = createCanvas(8, 8).getContext('2d'), CQW = { corta: 13, media: 10.9, '': 9.3, larga: 8 };   // el tamaño de cada línea en el teléfono, en cqw: el de sitio.css (.tl-p>p). La caja mide 78
/** Los renglones de una página, con los mismos cortes que en la app (`renglones`, en api/_dibujo.js): cada uno en su línea, y su tamaño si bajó un poco. Todo va en proporción al teléfono, así que se acomodan una sola vez. */
function porSentido(t) {
  const l = L.linea(t), z = CQW[talla(t)[0]] * 10; g.font = `${z}px Linea`; const r = L.renglones(l.w, (x) => g.measureText(x).width - .012 * z * x.length, 774, l.marca), w = t.split(' '); if (!r) return [junta(t, talla(t)[1]), 0];
  return [r.r.map(([a, b]) => w.slice(a, b).join('\u00a0')).join('\n'), r.t < 1 ? Math.floor(z * r.t * 10) / 100 : 0];
}
/** El papel de su última página, y su tinta: el de la app (`papelDe`, en api/_hoja.js). */
function papel([p, t], kids) { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), suma = (c) => c[0] * 2 + c[1] * 7 + c[2], claro = suma(n(p)) < suma(n(t)) ? t : p, tinta = claro === p ? t : p; return kids ? ['#ffffff', '#111111'] : ['#' + n(claro).map((x, i) => Math.round(x + ([255, 247, 230][i] - x) * .62).toString(16).padStart(2, '0')).join(''), tinta]; }
/** Doce de los que mejor empiezan, con lo que el teléfono necesita y sus renglones ya acomodados (_renglon.js). */
export function muestra(de) {
  const abre = (f) => JSON.parse(readFileSync(join(de, f), 'utf8')), van = abre('lunes/paginas.json');
  return Object.fromEntries([['adultos', 'paginas.json'], ['kids', 'paginas-kids.json']].map(([cat, f]) => { const L = abre(f).libros; return [cat, Object.fromEntries(['es', 'en'].map((lang) => [lang, van[cat].slice(0, 12).map((s) => {
    const x = L[s], en = lang === 'en', o = (en && x.en) || {}, i = o.i || x.i, h = papel(o.s || x.s, cat === 'kids'), P = (en ? x.P : x.p).map(porSentido), q = P.map((y) => y[1]);
    return { s, c: o.c || x.c, d: x.d, p: P.map((y) => y[0]), ...(q.some(Boolean) ? { q } : {}), e: junta(en ? x.E : x.e, 24), t: en ? x.T : x.t, a: x.a, i: /^https?:/.test(i) ? i : 'https://app.triggui.com/portadas/' + i, z: o.z || x.z, h };
  })]))]; }));
}
