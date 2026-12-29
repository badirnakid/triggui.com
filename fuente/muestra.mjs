// 📖 muestra.mjs · Los doce libros del teléfono de la portada y los doce de Kids: los que mejor empiezan los lunes (triggui-app, scripts/hojas/lunes.txt), con lo que el teléfono necesita. Sale a muestra.json con
// node scripts/construye.mjs --paginas <carpeta public de triggui-app>.
import { readFileSync } from 'node:fs'; import { join } from 'node:path'; import { junta, talla } from '../api/_renglon.js';
/** El papel de su última página, y su tinta: el de la app (`papelDe`, en api/_hoja.js). */
function papel([p, t], kids) { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), suma = (c) => c[0] * 2 + c[1] * 7 + c[2], claro = suma(n(p)) < suma(n(t)) ? t : p, tinta = claro === p ? t : p; return kids ? ['#ffffff', '#111111'] : ['#' + n(claro).map((x, i) => Math.round(x + ([255, 247, 230][i] - x) * .62).toString(16).padStart(2, '0')).join(''), tinta]; }
/** Doce de los que mejor empiezan, con lo que el teléfono necesita y sus renglones ya acomodados (_renglon.js). */
export function muestra(de) {
  const abre = (f) => JSON.parse(readFileSync(join(de, f), 'utf8')), van = abre('lunes/paginas.json'), acomoda = (t) => junta(t, talla(t)[1]);
  return Object.fromEntries([['adultos', 'paginas.json'], ['kids', 'paginas-kids.json']].map(([cat, f]) => { const L = abre(f).libros; return [cat, Object.fromEntries(['es', 'en'].map((lang) => [lang, van[cat].slice(0, 12).map((s) => {
    const x = L[s], en = lang === 'en', o = (en && x.en) || {}, i = o.i || x.i, h = papel(o.s || x.s, cat === 'kids');
    return { s, c: o.c || x.c, d: x.d, p: (en ? x.P : x.p).map(acomoda), e: junta(en ? x.E : x.e, 24), t: en ? x.T : x.t, a: x.a, i: /^https?:/.test(i) ? i : 'https://app.triggui.com/portadas/' + i, z: o.z || x.z, h };
  })]))]; }));
}
