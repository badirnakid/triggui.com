// 📖 /api/hoja · la imagen de un libro de «Abre tu libro» (C1059): GET ?b=<libro>&p=0 a 4&i=en&k=1&m=1. p=0, el libro cerrado; 1 a 4, esa página. i=en, en inglés; k=1, de Kids; m=1, el cerrado con la orilla negra, para el recuadro del correo; c=1, el cerrado a lo ancho, para el chat.
// La piden WhatsApp (la liga que alguien manda y las respuestas del robot) y el correo. Se dibuja con el catálogo de la app y se guarda una semana en la orilla de Vercel.
// Si el libro ya no está en el catálogo, la imagen de su página; si tampoco tiene, o si algo falla, la de siempre: nunca un hueco.
import { imagen, clave } from './_hoja.js';
const DE = { a: 'https://app.triggui.com/catalogo.json', k: 'https://app.triggui.com/catalogo-kids.json' }, guardados = {};
async function catalogo(q) {
  const g = guardados[q]; if (g && Date.now() - g.t < 6e5) return g.l;
  try { const r = await fetch(DE[q], { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('catálogo ' + r.status); const l = (await r.json()).libros; if (!Array.isArray(l) || !l.length) throw new Error('catálogo vacío'); guardados[q] = { t: Date.now(), l }; return l; } catch (e) { if (g) return g.l; throw e; }
}
/** Hay libros que salieron del catálogo y su página sigue: la liga que alguien mandó desde ahí enseña la imagen de esa página. */
async function laDeSuPagina(b, en, kids) {
  const de = 'https://app.triggui.com/' + (kids ? 'kids/' : '') + 't/' + b + '/';
  for (const f of b ? (en ? ['og_en.jpg'] : []).concat('og.jpg', 'og.png') : []) try { if ((await fetch(de + f, { method: 'HEAD', signal: AbortSignal.timeout(2500) })).ok) return de + f; } catch { /* sin red: la de siempre */ }
  return '';
}
export default async function handler(req, res) {
  const q = req.query || {}, b = String(q.b || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 160), k = Math.max(0, Math.min(4, Math.floor(Number(q.p)) || 0)), en = q.i === 'en', kids = q.k === '1', marco = q.m === '1', chat = q.c === '1';
  try {
    const x = (await catalogo(kids ? 'k' : 'a')).find((y) => clave(y) === b); if (!x) { const suya = await laDeSuPagina(b, en, kids); if (!suya) throw new Error('no está'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400'); res.setHeader('Location', suya); return res.status(302).end(); }
    const img = await imagen(x, { k, en, kids, marco, chat }); res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000'); return res.status(200).send(img);
  } catch (e) { console.error('hoja', b, k, e && e.message); res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60'); res.setHeader('Location', 'https://triggui.com/og/' + (kids ? 'kids' : 'adultos') + (en ? '-en' : '-es') + '.jpg'); return res.status(302).end(); }
}
