// 📖 _hoja.js · las imágenes de «Abre tu libro» (C1059): el libro cerrado y cada una de sus cuatro páginas, dibujadas en el momento con lo que dice el catálogo de hoy. Las usan la liga que
// alguien le manda a un amigo (api/liga.js), el WhatsApp y el correo. El libro lo dibuja api/_dibujo.js, el mismo dibujo de la app (scripts/trae-dibujo.mjs lo copia de triggui-app).
import { createCanvas, GlobalFonts, loadImage, Path2D } from '@napi-rs/canvas';
import fs from 'node:fs'; import path from 'node:path';
import L from './_dibujo.js';
if (!globalThis.Path2D) globalThis.Path2D = Path2D;   // el dibujo la pide para las orillas de las hojas
const AQUI = path.join(process.cwd(), 'api', '_letras');
let listas = null;
/** Las letras y el logotipo, una sola vez. */
async function letras() {
  if (!listas) listas = (async () => {
    for (const [f, n] of [['playfair-500.ttf', 'Linea'], ['playfair-700.ttf', 'LineaB'], ['archivo-400.ttf', 'Texto'], ['archivo-600.ttf', 'TextoB'], ['emoji.ttf', 'Dibujitos']]) if (!GlobalFonts.has(n) && !GlobalFonts.registerFromPath(path.join(AQUI, f), n)) throw new Error('No cargó la letra ' + f);
    return { logo: await loadImage(fs.readFileSync(path.join(AQUI, 'triggui.png'))) };
  })().catch((e) => { listas = null; throw e; });
  return listas;
}
const BLANCO = [255, 255, 255], NEGRO = [0, 0, 0], F = (1 + Math.sqrt(5)) / 2;
const contra = (a, b) => { a = L.luz(a) + .05; b = L.luz(b) + .05; return Math.max(a, b) / Math.min(a, b); };
const seLee = (c, papel, min) => { for (let i = 0; i < 60 && contra(c, papel) < min; i++) c = L.mez(c, NEGRO, .06); return c; };
const hex = /^#[0-9a-f]{6}$/i;
/** Con qué nombre se guarda y se manda un libro: el mismo de la app. */
export const clave = (b) => (b && b._slug) || String((b && b.titulo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** Los colores de su página: los mismos de la app (scripts/libro/libro.js, tintes). */
export function tintes(b, k, kids) {
  const st = (b.tarjeta && b.tarjeta.style) || {}, c = b.colores.map(L.rgb); let papel = L.rgb(hex.test(st.paper) ? st.paper : '#F4EFE4'), tinta = L.rgb(hex.test(st.ink) ? st.ink : '#1A1712'), marca; const ac = L.rgb(hex.test(st.accent) ? st.accent : b.colores[1]);
  if (L.luz(papel) < L.luz(tinta)) [papel, tinta] = [tinta, papel];
  if (kids) { papel = BLANCO; tinta = NEGRO; marca = [255, 214, 10]; } else { papel = L.mez(papel, [255, 247, 230], .62); tinta = seLee(tinta, papel, 8); marca = L.mez(papel, L.mez(ac, BLANCO, .35), .5); for (let t = 0; t < 40 && contra(tinta, marca) < 5.4; t++) marca = L.mez(marca, papel, .1); }
  return { papel, tinta, marca, acento: seLee(ac, papel, 4.7), suave: seLee(L.mez(papel, tinta, .72), papel, 4.7), c, parte: c[k] };
}
/** El libro que en inglés sale con otra edición (18 de adultos y 5 de Kids): sus colores y su papel, como hace la app. */
export const deIdioma = (b, en) => { const e = en && b.edicion_en; if (!e) return b; const r = { ...b }; for (const k of ['colores', 'textColors', 'fondo']) if (e[k]) r[k] = e[k]; if (e.style) r.tarjeta = { ...r.tarjeta, style: e.style }; return r; };
/** La página k (0 a 3): su palabra, su dibujito, su línea y lo que va marcado. */
export function pagina(b, k, en) {
  const cuatro = (q) => (en && Array.isArray(b[q + '_en']) && b[q + '_en'].length === 4 ? b[q + '_en'] : b[q]) || [], f = String(cuatro('frases')[k] || '').trim(), m = /^(\S+)\s+([\s\S]+)$/.exec(f), d = !!m && !/[\p{L}\p{N}]/u.test(m[1]) && /[^\x00-\xFF\u2010-\u2026]/.test(m[1]), n = ((b._nucleus || {})[en ? 'edition_blocks_en' : 'edition_blocks_es'] || [])[k];
  return { palabra: String(cuatro('palabras')[k] || ''), emoji: d ? m[1] : '', linea: d ? m[2] : f, marca: n && n.phrase === cuatro('frases')[k] ? String(n.marca || '') : '' };
}
export const sirve = (b) => !!(b && b.titulo && Array.isArray(b.colores) && b.colores.length === 4 && b.colores.every((c) => hex.test(c)) && [0, 1, 2, 3].every((k) => { const p = pagina(b, k); return p.palabra && p.linea; }));

/** Parte la línea en renglones parejos: que ninguno quede con una palabra sola ni el último muy corto. */
function renglones(g, t, ancho) {
  const w = t.split(' '), n = w.length, esp = g.measureText(' ').width, m = w.map((x) => g.measureText(x).width), mejor = Array(n + 1).fill(Infinity), de = Array(n + 1).fill(0); mejor[0] = 0; let total = 0; for (const x of m) total += x + esp;
  const meta = Math.min(ancho, Math.max(total / Math.ceil(total / ancho), ancho * .72));
  for (let j = 1; j <= n; j++) { let s = -esp; for (let i = j - 1; i >= 0; i--) { s += m[i] + esp; if (s > ancho) break; const falta = (meta - s) / ancho, corta = /^(a|al|con|de|del|e|el|en|la|las|lo|los|me|mi|ni|no|o|para|por|que|se|si|sin|su|sus|te|tu|tus|u|un|una|y|an|and|at|by|for|from|her|his|if|in|its|my|not|of|on|or|our|the|their|to|with|your)$/i.test(w[j - 1]) && j < n ? .03 : 0, sola = j - i === 1 && n > 3 ? .12 : 0, c = mejor[i] + (j === n ? (s < ancho * .3 ? .2 : 0) + Math.max(0, falta) ** 2 * .35 : falta * falta) + corta + sola; if (c < mejor[j]) { mejor[j] = c; de[j] = i; } } }
  if (!Number.isFinite(mejor[n])) return null; const r = []; for (let j = n; j > 0; j = de[j]) r.unshift(w.slice(de[j], j).join(' ')); return r;
}
/** Escribe la línea con su marcador, centrada en su caja: la letra más grande que quepa. */
function escribe(g, p, x, y, ancho, alto, t, max, min) {
  let i = p.marca ? p.linea.toLowerCase().indexOf(p.marca.toLowerCase()) : -1, j = i + p.marca.length; if (i >= 0) while (j < p.linea.length && /[.,;:!?…»”)]/.test(p.linea[j])) j++; if (i > 0 && /[¿¡«“(]/.test(p.linea[i - 1])) i--;
  const mide = (s) => { for (let z = max; z >= min; z -= 2) { g.font = `${z}px Linea`; const r = renglones(g, s, ancho); if (r && r.length * z * 1.3 <= alto) return { z, r }; } return null; };
  // lo marcado, en un solo renglón si con eso la letra no se achica de más
  const suelto = mide(p.linea) || { z: min, r: [p.linea] }, junto = i >= 0 && j - i <= 22 ? mide(p.linea.slice(0, i) + p.linea.slice(i, j).replace(/ /g, '\u00a0') + p.linea.slice(j)) : null, { z, r } = junto && junto.z >= suelto.z * .84 ? junto : suelto; g.font = `${z}px Linea`;
  const paso = z * 1.3, alta = r.length * paso, y0 = y + (alto - alta) / 2;
  let c = 0; r.forEach((s, k) => { const base = y0 + k * paso + paso * .5 + z * .335, a = Math.max(i, c), b = Math.min(j, c + s.length); if (i >= 0 && b > a) { const x0 = x + g.measureText(s.slice(0, a - c)).width, w = g.measureText(s.slice(a - c, b - c).trimEnd()).width; g.fillStyle = L.css(t.marca); g.fillRect(x0 - z * .06, base - z * .79, w + z * .12, z * 1.04); } g.fillStyle = L.css(t.tinta); g.fillText(s, x, base); c += s.length + 1; });
  return { z, abajo: y0 + alta };
}
const cabe = (g, s, ancho, z, fuente, min) => { for (; z > min; z--) { g.font = `${z}px ${fuente}`; if (g.measureText(s).width <= ancho) return s; } g.font = `${z}px ${fuente}`; if (g.measureText(s).width <= ancho) return s; while (s.length > 4 && g.measureText(s + '…').width > ancho) s = s.slice(0, -1).trimEnd(); return s + '…'; };

/** El libro abierto en esa página: a la izquierda, su dibujito y su palabra; a la derecha, su línea. */
function abierto(g, W, H, b, k, en, kids, logo) {
  const t = tintes(b, k, kids), p = pagina(b, k, en), canto = Math.round(W * .0125), lomo = W * (1 - 1 / F), aire = W * .055;
  g.fillStyle = L.css(t.papel); g.fillRect(0, 0, W, H);
  if (!kids) { let q = g.createLinearGradient(lomo - W * .07, 0, lomo + W * .07, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.47, 'rgba(0,0,0,.15)'); q.addColorStop(.5, 'rgba(0,0,0,.26)'); q.addColorStop(.53, 'rgba(0,0,0,.13)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(lomo - W * .07, 0, W * .14, H); }
  else { g.fillStyle = '#000'; g.fillRect(lomo - 2.5, 0, 5, H); }
  for (const x of [0, W - canto]) { t.c.forEach((c, i) => { g.fillStyle = L.css(c); g.fillRect(x, H * i / 4, canto, H / 4 + 1); }); if (kids) { g.fillStyle = '#000'; g.fillRect(x ? x - 4 : canto, 0, 4, H); } }
  const cx = (canto + lomo) / 2, ze = Math.round(H * .27); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  if (p.emoji) { g.font = `${ze}px Dibujitos`; g.fillStyle = '#000'; const m = g.measureText(p.emoji); g.fillText(p.emoji, cx, H * .382 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + H * .02); }
  if (kids) { const s = cabe(g, p.palabra, lomo - canto - aire * 1.6, Math.round(H * .078), 'TextoB', 26), w = g.measureText(s).width, z = parseFloat(g.font), y = H * .7; g.fillStyle = '#FFD60A'; g.fillRect(cx - w / 2 - z * .16, y - z * .36, w + z * .32, z * .46); g.fillStyle = '#000'; g.fillText(s, cx, y); }
  else { const s = cabe(g, p.palabra, lomo - canto - aire * 1.4, Math.round(H * .083), 'Linea', 26); g.fillStyle = L.css(t.acento); g.fillText(s, cx, H * .7); }
  // la firma, chiquita, con la tinta de la página
  { const w = Math.round(W * .082), h = Math.round(w * logo.height / logo.width), f = createCanvas(w * 2, h * 2), q = f.getContext('2d'); q.drawImage(logo, 0, 0, w * 2, h * 2); q.globalCompositeOperation = 'source-in'; q.fillStyle = L.css(t.tinta, .5); q.fillRect(0, 0, w * 2, h * 2); g.drawImage(f, cx - w / 2, H * .895 - h / 2, w, h); }
  g.textAlign = 'left'; const x = lomo + aire, ancho = W - canto - aire - x, titulo = (en && b.titulo_en) || b.titulo, pie = H * .2;
  escribe(g, p, x, H * .1, ancho, H - H * .1 - pie - H * .05, t, Math.round(H * .118), Math.round(H * .062));
  const y1 = H - H * .118; g.fillStyle = L.css(t.tinta); g.fillText(cabe(g, titulo.split(/:\s/)[0], ancho, Math.round(H * .054), 'LineaB', 24), x, y1); g.fillStyle = L.css(t.suave); g.fillText(cabe(g, (en ? 'by ' : 'de ') + b.autor, ancho, Math.round(H * .042), 'Texto', 20), x, y1 + H * .058);
}
/** El libro cerrado, con el canto pintado, en su cuarto. En el correo va dentro de un recuadro negro (marco): la luz se apaga antes de la orilla y no se ve dónde acaba la imagen. */
function cerrado(g, W, H, b, kids, marco) {
  const c = b.colores.map(L.rgb), h = H * .77, m = { W, cx: W / 2, y0: H * .09, h, w0: h / F, w1: h * .98, chispa: H * .07 };
  if (kids) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } else {
    g.fillStyle = '#08080c'; g.fillRect(0, 0, W, H); for (const [x, y, r, i, a] of [[.08, 0, .62, 0, .34], [1.02, .34, .6, 1, .26], [.3, 1.06, .7, 2, .3]]) { const q = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r); q.addColorStop(0, L.css(c[i], a)); q.addColorStop(1, L.css(c[i], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const q = g.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, W * .42); q.addColorStop(0, L.css(L.mez(c[2], BLANCO, .2), .42)); q.addColorStop(1, L.css(c[2], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (marco) { g.save(); g.translate(W / 2, H / 2); g.scale(W / 2, H / 2); const o = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, a] of [[0, 0], [.42, 0], [.56, .1], [.7, .34], [.82, .66], [.91, .89], [.97, .985], [1, 1]]) o.addColorStop(p, `rgba(8,8,12,${a})`); g.fillStyle = o; g.fillRect(-1, -1, 2, 2); g.restore(); }
  }
  L.pinta(g, { c: b.colores, kids }, m, { o: 0, u: .5, v: .5 });
}
/** Contesta la imagen en JPEG. k: 0, el libro cerrado (4 a 3, para el correo); 1 a 4, esa página (1.9 a 1, la medida de las ligas). chat: el cerrado también a 1.9 a 1, porque WhatsApp puede
 *  recortar a esa medida la imagen de un mensaje con botones: así el libro sale completo en cualquier teléfono. */
export async function imagen(b, { k = 0, en = false, kids = false, marco = false, chat = false, W = 1200, H = k || chat ? 630 : 900 } = {}) {
  const { logo } = await letras(); b = deIdioma(b, en); if (!sirve(b)) throw new Error('A este libro le falta algo'); const c = createCanvas(W, H), g = c.getContext('2d');
  if (k) abierto(g, W, H, b, k - 1, en, kids, logo); else cerrado(g, W, H, b, kids, marco);
  return c.encode('jpeg', 90);
}
