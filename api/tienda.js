// ═══════════════════════════════════════════════════════════
// 🛒 /api/tienda?b=<libro> · ¿dónde hay este libro, ahorita?
// ═══════════════════════════════════════════════════════════
// El catálogo dice en qué tienda estaba el libro el día que se revisó; una tienda lo agota o quita su página cualquier día, y «Comprar» llevaba a un error 404
// (Badir, 27 de diciembre de 2026, 00:39: «siempre mande a libros que sí hay»). Aquí se mira en el momento, con la misma regla del horno (api/_tiendas.js):
// Casa del Libro si lo tiene con existencias; si no, Gandhi. La app, las páginas de cada libro y la liga del correo y de WhatsApp (/ir/) preguntan al enseñar el
// botón, con /tiendas.js; mientras llega la respuesta, o si no llega, queda la tienda que marcó el catálogo.
//   200 { ok: true, tienda: 'casadelibro' | 'gandhi' | 'ninguna', url }       ninguna: hoy no la tiene ninguna de las dos
//   200 { ok: false }                                                         no se pudo mirar: se queda la marca
// Solo contesta por libros de Triggui (app.triggui.com/compras.json): no es una puerta para pedir otras páginas. La respuesta se guarda seis horas en la red de
// Vercel: a cada tienda se le pregunta, cuando mucho, cuatro veces al día por libro.
import { revisarLibro, crearLector, fichaCasaDelLibro } from './_tiendas.js';

export const config = { maxDuration: 25 };
const LISTA = 'https://app.triggui.com/compras.json', DIEZ_MINUTOS = 6e5;
let guardada = null, desde = 0;
async function lista() {
  if (guardada && Date.now() - desde < DIEZ_MINUTOS) return guardada;
  try { const r = await fetch(LISTA, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error('HTTP ' + r.status); guardada = await r.json(); desde = Date.now(); } catch (e) { if (!guardada) throw e; }
  return guardada;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://app.triggui.com');
  res.setHeader('X-Robots-Tag', 'noindex');
  const contesta = (estado, segundos, cuerpo) => { res.setHeader('Cache-Control', segundos ? `public, max-age=0, s-maxage=${segundos}, stale-while-revalidate=${segundos * 4}` : 'no-store'); return res.status(estado).json(cuerpo); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return contesta(405, 0, { ok: false });
  const b = String((req.query && req.query.b) || '');
  if (!/^[a-z0-9-]{1,160}$/.test(b)) return contesta(400, 0, { ok: false });
  try {
    const l = Object.prototype.hasOwnProperty.call(await lista(), b) ? guardada[b] : null;
    if (!l) return contesta(404, 600, { ok: false });
    const [titulo, autor, isbn, tienda, url, nombres, autor_tienda] = l, leer = crearLector({ intervaloMs: 150, topeMs: 6000, reintentos: 1 });
    // Lo más común: el libro sigue donde estaba. Una sola lectura.
    if (tienda === 'casadelibro' && /^https:\/\/casadelibro\.com\.mx\/productos\//.test(url)) {
      const f = await leer(url).catch(() => null);
      if (f && f.ok && fichaCasaDelLibro(f.cuerpo).disponible) return contesta(200, 21600, { ok: true, tienda, url });
    }
    const r = await revisarLibro({ titulo, autor, isbn: isbn || null, titulos_tienda: nombres || [], autor_tienda: autor_tienda || '' }, leer);
    return contesta(200, 21600, { ok: true, tienda: r.tienda, url: r.url || '' });
  } catch (e) {
    console.warn('tienda: ' + b + ': ' + String((e && e.message) || e).slice(0, 160));
    return contesta(200, 300, { ok: false });
  }
}
