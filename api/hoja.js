// 📖 /api/hoja · la imagen de un libro de «Te abrí un libro» (C1090): GET ?b=<libro>&p=0 a 4&n=1&i=en&k=1&m=1&v=3. p=0, el libro cerrado; 1 a 4, su cuento, que empieza con el color de esa parte; n, cuál de sus
// páginas (sin n, la primera). i=en, en inglés; k=1, de Kids; m=1, el cerrado con la orilla negra, para el recuadro del correo; c=1, el cerrado a lo ancho, para el chat; l=1, lo que importa en la franja de en medio, porque LinkedIn corta arriba y abajo. v no se lee: cambia cuando
// cambia el dibujo, para que nadie guarde el de antes (WhatsApp y la orilla de Vercel recuerdan la imagen por su dirección).
// La piden WhatsApp (la liga que alguien manda y las respuestas del robot) y el correo. Se dibuja con las páginas de la app (paginas.json) y se guarda una semana en la orilla de Vercel.
// Si el libro ya no está en el catálogo, la imagen de su página; si tampoco tiene, o si algo falla, la de siempre: nunca un hueco.
import { imagen } from './_hoja.js';
const DE = { a: 'https://app.triggui.com/paginas.json', k: 'https://app.triggui.com/paginas-kids.json' }, guardados = {};
export async function paginas(q) {
  const g = guardados[q]; if (g && Date.now() - g.t < 6e5) return g.l;
  try { const r = await fetch(DE[q], { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('páginas ' + r.status); const l = (await r.json()).libros; if (!l || !Object.keys(l).length) throw new Error('sin páginas'); guardados[q] = { t: Date.now(), l }; return l; } catch (e) { if (g) return g.l; throw e; }
}
/** Hay libros que salieron del catálogo y su página sigue: la liga que alguien mandó desde ahí enseña la imagen de esa página. */
async function laDeSuPagina(b, en, kids) {
  const de = 'https://app.triggui.com/' + (kids ? 'kids/' : '') + 't/' + b + '/';
  for (const f of b ? (en ? ['og_en.jpg'] : []).concat('og.jpg', 'og.png') : []) try { if ((await fetch(de + f, { method: 'HEAD', signal: AbortSignal.timeout(2500) })).ok) return de + f; } catch { /* sin red: la de siempre */ }
  return '';
}
export default async function handler(req, res) {
  const q = req.query || {}, b = String(q.b || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 160), k = Math.max(0, Math.min(4, Math.floor(Number(q.p)) || 0)), en = q.i === 'en', kids = q.k === '1', marco = q.m === '1', chat = q.c === '1', franja = q.l === '1', n = Math.max(1, Math.min(4, Math.floor(Number(q.n)) || 1));
  try {
    const x = (await paginas(kids ? 'k' : 'a'))[b]; if (!x) { const suya = await laDeSuPagina(b, en, kids); if (!suya) throw new Error('no está'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400'); res.setHeader('Location', suya); return res.status(302).end(); }
    const img = await imagen(x, { k, n, en, kids, marco, chat, franja }); res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000'); return res.status(200).send(img);
  } catch (e) { console.error('hoja', b, k, e && e.message); res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60'); res.setHeader('Location', 'https://triggui.com/og/' + (kids ? 'kids' : 'adultos') + (en ? '-en' : '-es') + '.jpg'); return res.status(302).end(); }
}
