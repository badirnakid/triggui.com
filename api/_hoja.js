// 📖 _hoja.js · las imágenes de «Te abrí un libro» (C1090; antes, «Abre tu libro», C1059): el libro cerrado y las páginas con que se cuenta, dibujadas en el momento con lo que dice
// app.triggui.com/paginas.json, el mismo archivo de la app. Las usan la liga que alguien le manda a un amigo (api/liga.js), el WhatsApp y el correo. El libro cerrado lo dibuja api/_dibujo.js, el mismo
// dibujo de la app (scripts/trae-dibujo.mjs lo copia de triggui-app); la página, con las medidas de scripts/libro/libro.css (.lt-estampa). Los dibujitos van impresos con la tinta de su página, como en la app
// (C1140; api/_letras/tinta.ttf es Noto Emoji de una sola tinta, peso 400, licencia abierta SIL OFL 1.1).
import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas';
import path from 'node:path';
import L from './_dibujo.js';
if (!globalThis.Path2D) globalThis.Path2D = Path2D;   // el dibujo la pide para las orillas de las hojas
const AQUI = path.join(process.cwd(), 'api', '_letras');
let listas = null;
/** Las letras, una sola vez. */
async function letras() {
  if (!listas) listas = (async () => {
    for (const [f, n] of [['playfair-500.ttf', 'Linea'], ['tinta.ttf', 'Dibujitos']]) if (!GlobalFonts.has(n) && !GlobalFonts.registerFromPath(path.join(AQUI, f), n)) throw new Error('No cargó la letra ' + f);
    return true;
  })().catch((e) => { listas = null; throw e; });
  return listas;
}
const BLANCO = [255, 255, 255], F = (1 + Math.sqrt(5)) / 2;
const contra = (a, b) => { a = L.luz(a) + .05; b = L.luz(b) + .05; return Math.max(a, b) / Math.min(a, b); };
const hex = /^#[0-9a-f]{6}$/i;
/** Los colores de un libro en ese idioma: el que en inglés sale con otra edición trae los suyos, como en la app. */
export const colores = (f, en) => (en && f.en && f.en.c) || f.c;
/** Un color y su letra, y en qué orden salen: lo mismo que `acomoda` y `orden` de la app (scripts/libro/libro.js). */
export function acomoda(c) { let v = L.rgb(c); if (contra(v, BLANCO) < 3.1) return [c, '#000000']; for (let i = 0; i < 30 && contra(v, BLANCO) < 4.55; i++) v = v.map((q) => Math.floor(q * .98)); return ['#' + v.map((x) => ('0' + Math.round(x).toString(16)).slice(-2)).join(''), '#ffffff']; }
export function orden(c, k, n) { const r = [0, 1, 2, 3].filter((i) => i !== k).sort((a, b) => L.luz(L.rgb(c[b])) - L.luz(L.rgb(c[a]))); return [k].concat(n > 3 ? r : n > 2 ? [r[0], r[2]] : [r[2]]).slice(0, n); }
export const papelDe = (f, en, kids) => { const p = L.rgb(((en && f.en && f.en.s) || f.s || [])[0] || '#F4EFE4'), t = L.rgb(((en && f.en && f.en.s) || f.s || [])[1] || '#1A1712'); return kids ? BLANCO : L.mez(L.luz(p) < L.luz(t) ? t : p, [255, 247, 230], .62); };
export const sirve = (f) => !!(f && f.t && Array.isArray(f.c) && f.c.length === 4 && f.c.every((c) => hex.test(c)) && Array.isArray(f.p) && f.p.length > 1 && f.p.length < 5 && Array.isArray(f.P) && f.P.length === f.p.length);

/** Parte la línea en renglones parejos: que ninguno quede con una palabra sola ni el último muy corto. */
function renglones(g, t, ancho) {
  const w = t.split(' '), n = w.length, esp = g.measureText(' ').width, m = w.map((x) => g.measureText(x).width), mejor = Array(n + 1).fill(Infinity), de = Array(n + 1).fill(0); mejor[0] = 0; let total = 0; for (const x of m) total += x + esp;
  const meta = Math.min(ancho, Math.max(total / Math.ceil(total / ancho), ancho * .72));
  for (let j = 1; j <= n; j++) { let s = -esp; for (let i = j - 1; i >= 0; i--) { s += m[i] + esp; if (s > ancho) break; const falta = (meta - s) / ancho, corta = /^(a|al|con|de|del|e|el|en|la|las|lo|los|me|mi|ni|no|o|para|por|que|se|si|sin|su|sus|te|tu|tus|u|un|una|y|an|and|at|by|for|from|her|his|if|in|its|my|not|of|on|or|our|the|their|to|with|your)$/i.test(w[j - 1]) && j < n ? .03 : 0, sola = j - i === 1 && n > 3 ? .12 : 0, c = mejor[i] + (j === n ? (s < ancho * .3 ? .2 : 0) + Math.max(0, falta) ** 2 * .35 : falta * falta) + corta + sola; if (c < mejor[j]) { mejor[j] = c; de[j] = i; } } }
  if (!Number.isFinite(mejor[n])) return null; const r = []; for (let j = n; j > 0; j = de[j]) r.unshift(w.slice(de[j], j).join(' ')); return r;
}
/** La letra más grande con la que la línea cabe en su caja. */
function mide(g, t, ancho, alto, max, min, aire) { for (let z = max; z >= min; z--) { g.font = `${z}px Linea`; const r = renglones(g, t, ancho); if (r && r.length * z * aire <= alto) return { z, r, cabe: true }; } g.font = `${min}px Linea`; return { z: min, r: renglones(g, t, ancho) || [t], cabe: false }; }
/** Los renglones de una página, con los mismos cortes que en la app: por sentido (`renglones`, en api/_dibujo.js). */
function porSentido(g, l, ancho, alto, max, min, aire) {
  for (let z = max; z >= min; z--) { g.font = `${z}px Linea`; const r = L.renglones(l.w, (x) => g.measureText(x).width, ancho, l.marca), q = r && Math.floor(z * r.t); if (r && r.r.length * q * aire <= alto) return { z: q, r: r.r.map(([a, b]) => l.w.slice(a, b).join(' ')), cabe: true }; }
  return mide(g, l.t, ancho, alto, min, min, aire);
}
/** 📐 La puntita doblada de la app (.lt-punta, en scripts/libro/libro.css): arriba a la derecha se asoma el color de la que sigue, porque hay otra página (C1094). x, la orilla de la página; s, su tamaño. */
export const PUNTA = 26.5;
function puntita(g, x, s, fondo, sigue, kids) {
  const tramo = (l) => { const q = g.createLinearGradient(x - s, s, x, 0); for (const [p, c] of l) q.addColorStop(p, c); return q; }, forma = (dx = 0, dy = 0) => { g.beginPath(); g.roundRect(x - s + dx, -s + dy, s, s * 2, [0, 0, 0, s * .19]); }, u = s / 42;
  g.save(); g.beginPath(); g.rect(0, 0, x, s * 2); g.clip();
  if (kids) { g.fillStyle = '#000'; forma(-2.5 * u, 2.5 * u); g.fill(); } else { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10 * u; g.shadowOffsetX = -3 * u; g.shadowOffsetY = 4 * u; g.fillStyle = sigue; forma(1.5 * u, -1.5 * u); g.fill(); g.restore(); }
  forma(); g.clip(); const reves = L.css(L.mez(L.rgb(fondo), BLANCO, .26));
  for (const f of [sigue, tramo([[0, 'rgba(0,0,0,0)'], [.5, 'rgba(0,0,0,0)'], [.501, 'rgba(0,0,0,.38)'], [.74, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']])]) { g.fillStyle = f; g.fillRect(x - s, 0, s, s); }
  g.beginPath(); g.moveTo(x - s, 0); g.lineTo(x, s); g.lineTo(x - s, s); g.closePath(); for (const f of [reves, tramo([[0, 'rgba(255,255,255,0)'], [.12, 'rgba(255,255,255,0)'], [.38, 'rgba(255,255,255,.3)'], [.496, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,.08)']])]) { g.fillStyle = f; g.fill(); }
  g.restore();
}
/** 📐 La franja de en medio que se ve en todos lados: LinkedIn, en sus mensajes, pinta la imagen de la liga en una caja baja (120 o 170 de alto, a todo lo ancho) y corta arriba y abajo por igual; en la más
 *  baja queda poco más de la mitad. Lo que importa va ahí (l=1); lo demás, la puntita y el número, se ve donde sale completa. Medido en su hoja de estilo el 30 de diciembre de 2026. */
export const FRANJA = .5;
/** Una página de su cuento: el color, su dibujito y su línea; a la derecha se asoman las que faltan y su papel, y arriba, su puntita. n, cuál: 0 es la primera. franja, todo en la de en medio. */
export function cuento(g, W, H, f, k, n, en, kids, franja = false, blanca = false) {
  const c = colores(f, en), P = en ? f.P : f.p, N = P.length, o = orden(c, k, N), u = W / 330, paso = 3 * u, r = 8 * u, [fondo, tinta] = acomoda(c[o[n]]), l = L.linea(String(P[n]).trim()), limpia = l.t;
  g.fillStyle = blanca ? '#fff' : kids ? '#000' : '#0d0d10'; g.fillRect(0, 0, W, H);
  const hoja = (x, color, orla = .8) => { g.fillStyle = color; g.beginPath(); g.roundRect(-r, 0, x + r, H, r); g.fill(); if (kids) { g.strokeStyle = '#000'; g.lineWidth = orla * u; g.stroke(); } };
  hoja(W, L.css(papelDe(f, en, kids))); for (let i = N - 1; i > n; i--) hoja(W - (N - i) * paso, acomoda(c[o[i]])[0]); const orilla = W - (N - n) * paso; hoja(orilla, fondo, 1.6);
  if (!kids) { const q = g.createLinearGradient(0, 0, orilla, 0); for (const [p, x] of [[0, 'rgba(0,0,0,.32)'], [.032, 'rgba(0,0,0,.12)'], [.07, 'rgba(0,0,0,.03)'], [.1, 'rgba(255,255,255,.12)'], [.17, 'rgba(255,255,255,0)']]) q.addColorStop(p, x); g.fillStyle = q; g.fillRect(0, 0, orilla - r, H); }
  puntita(g, orilla, PUNTA * u, fondo, n + 1 < N ? acomoda(c[o[n + 1]])[0] : L.css(papelDe(f, en, kids)), kids);
  // el dibujito, a la izquierda, y la línea, en lo que queda
  const ze = W * .16, x0 = W * .09, x = x0 + ze * 1.17 + W * .045, ancho = orilla - W * .055 - x, largo = limpia.length, z0 = Math.round(W * (largo <= 26 ? .084 : largo > 70 ? .066 : .07)); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  { const d = String(f.d[n] || '').replace(/\uFE0F/g, ''); g.font = `${Math.round(ze * 1.06)}px Dibujitos`; g.fillStyle = tinta; const m = g.measureText(d); g.fillText(d, x0 - ze * .05, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  const toca = PUNTA * u + 6, choca = (m) => { g.font = `${m.z}px Linea`; return m.r.some((s, i) => H / 2 + (i * 1.2 + .2 - m.r.length * .6) * m.z < toca && x + g.measureText(s).width > orilla - toca); }, chica = Math.round(W * .036); let M = porSentido(g, l, ancho, H * (franja ? FRANJA : .8), z0, chica, 1.2); if (choca(M)) M = porSentido(g, l, ancho, H - toca * 2, z0, chica, 1.2);   // ninguna línea se mete debajo de la puntita
  const { z, r: R, cabe } = M; g.font = `${z}px Linea`; g.fillStyle = tinta; const y0 = H / 2 - R.length * z * 1.2 / 2; let van = 0; const i0 = l.marca ? l.a : -1, i1 = l.b;
  R.forEach((s, i) => { const y = y0 + i * z * 1.2 + z * .6 + z * .335, a = Math.max(i0, van), b = Math.min(i1, van + s.length); g.fillText(s, x, y); if (i0 >= 0 && b > a) { const xa = x + g.measureText(s.slice(0, a - van)).width; g.fillRect(xa, y + z * .1, g.measureText(s.slice(a - van, b - van).trimEnd()).width, Math.max(3, z * .055)); } van += s.length + 1; });
  { g.font = `${Math.round(W * .036)}px Linea`; const s = String(n + 1); g.fillText(s, orilla - W * .034 - g.measureText(s).width, H - H * .062); }
  return { z, renglones: R, cabe, choca: choca(M) };
}
/** El libro cerrado, con el canto pintado, en su cuarto. En el correo va dentro de un recuadro negro (marco): la luz se apaga antes de la orilla y no se ve dónde acaba la imagen. */
function cerrado(g, W, H, de, kids, marco, franja) {
  const c = de.map(L.rgb), h = H * (franja ? .43 : .77), m = { W, cx: W / 2, y0: H * (franja ? .27 : .09), h, w0: h / F, w1: h * .98, chispa: H * (franja ? .04 : .07) };
  if (kids) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } else {
    g.fillStyle = '#08080c'; g.fillRect(0, 0, W, H); for (const [x, y, r, i, a] of [[.08, 0, .62, 0, .34], [1.02, .34, .6, 1, .26], [.3, 1.06, .7, 2, .3]]) { const q = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r); q.addColorStop(0, L.css(c[i], a)); q.addColorStop(1, L.css(c[i], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const q = g.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, W * .42); q.addColorStop(0, L.css(L.mez(c[2], BLANCO, .2), .42)); q.addColorStop(1, L.css(c[2], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (marco) { g.save(); g.translate(W / 2, H / 2); g.scale(W / 2, H / 2); const o = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, a] of [[0, 0], [.42, 0], [.56, .1], [.7, .34], [.82, .66], [.91, .89], [.97, .985], [1, 1]]) o.addColorStop(p, `rgba(8,8,12,${a})`); g.fillStyle = o; g.fillRect(-1, -1, 2, 2); g.restore(); }
  }
  L.pinta(g, { c: de, kids }, m, { o: 0, u: .5, v: .5 });
}
/** Contesta la imagen en JPEG de un libro (f, su renglón de paginas.json). k: 0, el libro cerrado (4 a 3, para el correo); 1 a 4, su cuento, empezando por el color de esa parte (1.9 a 1, la medida de las
 *  ligas); n, cuál página, desde 1. chat: el cerrado también a 1.9 a 1, porque WhatsApp puede recortar a esa medida la imagen de un mensaje con botones: así el libro sale completo en cualquier teléfono.
 *  franja: lo que importa, en la franja de en medio, para las ligas que se mandan por LinkedIn. blanca: las esquinas del libro, en blanco, para que se vea suelto en un correo (la firma). */
export async function imagen(f, { k = 0, n = 1, en = false, kids = false, marco = false, chat = false, franja = false, blanca = false, W = 1200, H = k || chat ? 630 : 900 } = {}) {
  await letras(); if (!sirve(f)) throw new Error('A este libro le falta algo'); const c = createCanvas(W, H), g = c.getContext('2d');
  if (k) cuento(g, W, H, f, k - 1, Math.max(0, Math.min(f.p.length, n) - 1), en, kids, franja, blanca); else cerrado(g, W, H, colores(f, en), kids, marco, franja);
  return c.encode('jpeg', 90);
}
