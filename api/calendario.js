// 📅 /lunes.ics · «Una historia para tu lunes», para quien la quiere en su calendario (C1123): cada lunes a las 8:00, una cita de un cuarto de hora con la historia completa y su liga. /en/lunes.ics, en inglés.
// Trae las ocho semanas de antes y las tres que vienen: hay calendarios que se ponen al día una vez por semana. No ocupa la agenda (TRANSPARENT). La cita de un lunes no cambia nunca de identidad (UID) ni de sello, para que nadie la vea dos veces.
import { paginas } from './hoja.js'; import { lunesDe, palabraDe, libroDe, nombreDe, suma, PRIMERO, ZONA } from './_lunes.js';
const DICE = {
  es: { nombre: 'Una historia para tu lunes', que: 'Una historia corta, siempre de un libro. Se lee en treinta segundos.', abre: '¿De qué libro es? Ábrelo: ' },
  en: { nombre: 'A story for your Monday', que: 'A short story, always from a book. It takes thirty seconds to read.', abre: 'Which book is it from? Open it: ' }
};
const limpia = (t) => String(t).replace(/\*/g, ''), dice = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Un renglón mide 75 bytes como mucho; si no cabe, sigue en el de abajo con un espacio, sin partir una letra. */
export function dobla(r) { const o = []; let l = '', b = 0; for (const c of r) { const n = Buffer.byteLength(c); if (b + n > (o.length ? 74 : 75)) { o.push(l); l = ''; b = 0; } l += c; b += n; } o.push(l); return o.join('\r\n '); }
export function calendario(libros, en, ahora = new Date()) {
  const D = DICE[en ? 'en' : 'es'], hoy = lunesDe(ahora), sitio = 'https://triggui.com' + (en ? '/en' : '') + '/lunes', L = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Triggui//${D.nombre}//${en ? 'EN' : 'ES'}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'NAME:' + dice(D.nombre), 'X-WR-CALNAME:' + dice(D.nombre), 'X-WR-CALDESC:' + dice(D.que), 'X-WR-TIMEZONE:' + ZONA,
    'X-APPLE-CALENDAR-COLOR:#E8A838', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D', 'BEGIN:VTIMEZONE', 'TZID:' + ZONA, 'BEGIN:STANDARD', 'DTSTART:20221030T020000', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'END:STANDARD', 'END:VTIMEZONE'];
  for (let i = -8; i <= 3; i++) {
    const l = suma(hoy, i * 7); if (l < PRIMERO) continue; const w = palabraDe(l), f = libros[libroDe(w)], P = f && (en ? f.P : f.p); if (!P || !P.length) continue; const d = l.replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:${l}${en ? '-en' : ''}@lunes.triggui.com`, `DTSTAMP:${suma(l, -21).replace(/-/g, '')}T140000Z`, `DTSTART;TZID=${ZONA}:${d}T080000`, `DTEND;TZID=${ZONA}:${d}T081500`, 'SUMMARY:' + dice(`${(f.d || [])[0] || '📖'} ${nombreDe(w, en)}`),
      'DESCRIPTION:' + dice(P.map(limpia).join('\n\n') + '\n\n' + D.abre + sitio + '/' + l), `URL:${sitio}/${l}`, 'TRANSP:TRANSPARENT', 'STATUS:CONFIRMED', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + dice(nombreDe(w, en)), 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.map(dobla).join('\r\n') + '\r\n';
}
export default async function handler(req, res) {
  const en = (req.query || {}).i === 'en';
  try { const t = calendario(await paginas('a'), en); if (!t.includes('BEGIN:VEVENT')) throw new Error('sin historias'); res.setHeader('Content-Type', 'text/calendar; charset=utf-8'); res.setHeader('Content-Disposition', 'inline; filename="' + (en ? 'a-story-for-your-monday' : 'una-historia-para-tu-lunes') + '.ics"'); res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600'); return res.status(200).send(t); }
  catch (e) { console.error('calendario', e && e.message); res.setHeader('Cache-Control', 'no-store'); res.setHeader('Retry-After', '600'); return res.status(503).send('Vuelve en unos minutos.'); }   // con un error, el calendario de cada quien se queda con lo que ya tenía
}
