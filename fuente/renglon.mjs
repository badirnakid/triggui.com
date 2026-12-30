// ✂️ renglon.mjs · Los renglones de las páginas se cortan por sentido, como los del libro (29 de diciembre de 2026): la palabra chica («de», «un», «the») se queda con la que sigue,
// el dibujo con la suya, y la última no se queda sola. En los títulos y en las frases grandes, lo que va junto es una pieza, <t-j> (sitio.css): baja entera al otro renglón y, si no le cabe ni así, se parte por dentro; nada se sale. Tiene su propia etiqueta para que ninguna regla de los `span` la toque.
// En lo demás, son espacios que no se cortan. No se tocan las tarjetas de los libros ni el teléfono de la portada: los dibuja también quien abre la página (piezas.js), y el mensaje es, palabra por palabra, el del robot.
import { junta } from '../api/_renglon.js';
// Cuántas letras van juntas, cuando mucho. En las listas y los párrafos es lo que entra en el teléfono más angosto (320 de ancho).
const CABE = { h1: 16, h2: 18, h3: 19, summary: 22, li: 22, p: 14 }, ENTRADA = 21, MANI = 20, N = '\u00a0', largo = (x) => x.replace(/&\w+;/g, '·').length;
function pega(t, cabe, fin) {
  if (t.includes('\n')) return t.split('\n').map((x) => pega(x, cabe, fin)).join('\n');
  t = junta(t.replace(/ (?=\p{Extended_Pictographic})/gu, N).replace(/\b(los|las|el|la|lo|ones) que (?=\S)|\bones that (?=\S)/gi, (x) => x.replace(' ', N)), cabe);   // «los que», una sola palabra
  if (!fin) return t;
  const i = t.trimEnd().lastIndexOf(' '), j = t.lastIndexOf(' ', i - 1), sola = !t.slice(i).trim().includes(N);   // la última palabra, si va sola, con la de antes
  return i > 0 && sola && largo(t.slice(j + 1).trim()) <= cabe ? t.slice(0, i) + N + t.slice(i + 1) : t;
}
const piezas = (t) => t.replace(/[^ \n]*\u00a0[^ \n]*/g, (x) => `<t-j>${x.replaceAll(N, ' ')}</t-j>`);
const nodos = (h, cabe, titulo) => { const x = h.split(/(<[^>]+>)/), u = x.reduce((a, s, i) => (i % 2 === 0 && s.trim() ? i : a), -1); return x.map((s, i) => { if (i % 2 || (titulo && /^<span/.test(x[i - 1] || ''))) return s; const r = pega(s, cabe, i === u || /^<br/.test(x[i + 1] || '')); return titulo ? piezas(r) : r; }).join(''); };
/** La página ya armada, con sus títulos, listas y párrafos pegados. Con `solo`, nada más los títulos y la entrada (el aviso de privacidad se lee corrido). */
export function sentido(html, solo) {
  return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<article class="tj"[\s\S]*?<\/article>|<div class="demo"[\s\S]*?(?=<p class="demo-ayuda"))/).map((trozo, k) => (k % 2 ? trozo : trozo
    .replace(/(<section class="mani"[^>]*>)([\s\S]*?)(<\/section>)/g, (_, a, m, z) => a + m.replace(/<p>([\s\S]*?)<\/p>/g, (_, x) => `<p data-r>${nodos(x, MANI, true)}</p>`) + z)
    .replace(/(<(h1|h2|h3|summary|li|p)(?=[\s>])([^>]*)>)((?:(?!<(?:h1|h2|h3|summary|li|p|ul|ol|div)[\s>])[\s\S])*?)(<\/\2>)/g, (todo, a, e, at, x, z) => (/data-r/.test(at) || (solo && (e === 'li' || (e === 'p' && !/class="entrada"/.test(at)))) ? todo : a + nodos(x, /class="(sub|entrada)"/.test(at) ? ENTRADA : CABE[e], /^h/.test(e)) + z))
    .replace(/<p data-r>/g, '<p>'))).join('');
}
