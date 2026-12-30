// ✂️ renglon.mjs · Los renglones de las páginas se cortan por sentido, como los del libro (29 de diciembre de 2026): la palabra chica («de», «un», «the») se queda con la que sigue,
// el dibujo con la suya, y la última no se queda sola. En los títulos y en las frases grandes, lo que va junto es una pieza, <t-j> (sitio.css): baja entera al otro renglón y, si no le cabe ni así, se parte por dentro; nada se sale. Tiene su propia etiqueta para que ninguna regla de los `span` la toque.
// En lo demás, son espacios que no se cortan. No se tocan las tarjetas de los libros ni el teléfono de la portada: los dibuja también quien abre la página (piezas.js), y el mensaje es, palabra por palabra, el del robot.
import { junta } from '../api/_renglon.js';
// Cuántas letras van juntas, cuando mucho. En las listas y los párrafos es lo que entra en el teléfono más angosto (320 de ancho).
const CABE = { h1: 16, h2: 18, h3: 19, summary: 22, li: 22, p: 20 }, ENTRADA = 21, MANI = 20, N = '\u00a0', largo = (x) => x.replace(/&\w+;/g, '·').length;
// Lo que se lee de un golpe, tampoco se separa: «treinta segundos», «voz alta», «cada lunes», «primer libro», «Triggui Kids», «out loud»; y el artículo que abre unas comillas o un paréntesis («El…), con la suya.
const JUNTOS = [/(?<![\p{L}\d])(cada|este|esta|estos|estas|esa|otro|otra|nuestro|treinta|every|each|another|this|these|thirty|our) (?!(?:cada|cuando|every|en|de|para|por|on|in|for|of) )(?=[\p{L}\d])/giu, /([«“"(](?:el|la|los|las|un|una|the|an|a)) (?=\S)/giu, /(\d) (?=(?:días|free|días)(?!\p{L}))/giu,
  /(voz) (?=alta)/gi, /(cuál) (?=es(?!\p{L}))/giu, /(muchas) (?=veces)/gi, /(temas) (?=delicados)/gi, /(triggui) (?=kids)/gi, /(out) (?=loud)/gi, /(find) (?=out)/gi, /(goes) (?=on(?!\p{L}))/giu, /(free) (?=days)/gi, /(payment) (?=details)/gi, /(delicate) (?=topics)/gi, /(final) (?=approval)/gi, /(paper) (?=one|book)/gi, /(privacy) (?=notice)/gi];
const PRIMERO = /(?<![\p{L}\d])(primer|primera|first) (?=\p{L})/giu;   // en un título angosto, «Su primer / cuento llega hoy» se lee bien: ahí no
const golpe = (t, titulo) => (titulo ? JUNTOS : [...JUNTOS, PRIMERO]).reduce((x, re) => x.replace(re, (_, a) => a + N), t);
function pega(t, cabe, fin, titulo) {
  if (t.includes('\n')) return t.split('\n').map((x) => pega(x, cabe, fin, titulo)).join('\n');
  t = junta(golpe(t, titulo).replace(/ (?=\p{Extended_Pictographic})/gu, N).replace(/\b(los|las|el|la|lo|ones) que (?=\S)|\bones that (?=\S)/gi, (x) => x.replace(' ', N)), cabe).replace(/(?<!\p{L})((?:y|e|o|and|or),) ([^ \n]+)/giu, (x, a, z) => (largo(x) <= cabe ? a + N + z : x));   // «los que», una sola palabra; y «y, si es tu primera vez», de corrido
  if (!fin) return t;
  const i = t.trimEnd().lastIndexOf(' '), j = t.lastIndexOf(' ', i - 1), sola = !t.slice(i).trim().includes(N);   // la última palabra, si va sola, con la de antes
  return i > 0 && sola && largo(t.slice(j + 1).trim()) <= cabe ? t.slice(0, i) + N + t.slice(i + 1) : t;
}
/** Un texto suelto, pegado igual: el que la página cambia sola (el pie de la caja de Trigguift). */
export const pegado = (t) => pega(t, CABE.p, true);
const piezas = (t) => t.replace(/[^ \n]*\u00a0[^ \n]*/g, (x) => `<t-j>${x.replaceAll(N, ' ')}</t-j>`);
const nodos = (h, cabe, titulo) => { const x = h.split(/(<[^>]+>)/), u = x.reduce((a, s, i) => (i % 2 === 0 && s.trim() ? i : a), -1); return x.map((s, i) => { if (i % 2 || (titulo && /^<span/.test(x[i - 1] || ''))) return s; const r = pega(s, cabe, i === u || /^<br/.test(x[i + 1] || ''), titulo); return titulo ? piezas(r) : r; }).join(''); };
/** La página ya armada, con sus títulos, listas y párrafos pegados. Con `solo`, nada más los títulos y la entrada (el aviso de privacidad se lee corrido). */
export function sentido(html, solo) {
  return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<article class="tj"[\s\S]*?<\/article>|<div class="demo"[\s\S]*?(?=<p class="demo-ayuda"))/).map((trozo, k) => (k % 2 ? trozo : trozo
    .replace(/(<section class="mani"[^>]*>)([\s\S]*?)(<\/section>)/g, (_, a, m, z) => a + m.replace(/<p>([\s\S]*?)<\/p>/g, (_, x) => `<p data-r>${nodos(x, MANI, true)}</p>`) + z)
    .replace(/(<(h1|h2|h3|summary|li|p)(?=[\s>])([^>]*)>)((?:(?!<(?:h1|h2|h3|summary|li|p|ul|ol|div)[\s>])[\s\S])*?)(<\/\2>)/g, (todo, a, e, at, x, z) => (/data-r/.test(at) || (solo && (e === 'li' || (e === 'p' && !/class="entrada"/.test(at)))) ? todo : a + nodos(x, /class="(sub|entrada)"/.test(at) ? ENTRADA : CABE[e], /^h/.test(e)) + z))
    .replace(/<p data-r>/g, '<p>'))).join('');
}
