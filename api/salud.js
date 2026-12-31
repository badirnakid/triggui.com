// 🦉 /api/salud · para el vigía de cada mañana (triggui-app, scripts/vigia.py; 30 de diciembre de 2026): qué día salieron el último correo y el último WhatsApp del lunes, y qué tiene programado el cartero (Apps Script,
// waSalud_) y qué mensajes no tiene Meta aprobados. Y si sirven las llaves del sitio (api/_llaves.js), con sí o no. Solo eso, fechas y nombres de funciones: ni personas, ni cuántas son. La respuesta dura diez minutos en la orilla y no acepta preguntas distintas: nadie puede cansar al cartero pidiéndosela a cada rato.
import { puente, listo } from './wa.js';
import { llaves } from './_llaves.js';
const fecha = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');
/** «nombre idioma CÓMO_VA» de los mensajes que Meta no tiene aprobados; nada si el cartero no lo pudo saber. */
const mensajes = (l) => (Array.isArray(l) ? l.map(String).filter((x) => /^\w{1,120} \w{2,8} [A-Z_]{4,24}$/.test(x)).sort().slice(0, 40) : null);
export async function GET(request) {
  const dice = (cuerpo, status, guarda) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': guarda ? 'public, max-age=0, s-maxage=600' : 'no-store', 'X-Robots-Tag': 'noindex' } });
  if (new URL(request.url).search) return dice({ ok: false }, 400, true);
  const [r, k] = await Promise.all([listo() ? puente({ tipo: 'salud' }) : { ok: false }, llaves()]), d = r.datos || {};
  if (!r.ok) return dice({ ok: false }, 503, false);
  return dice({ ok: true, correo: fecha(d.correo), whatsapp: fecha(d.whatsapp), activadores: [...new Set((Array.isArray(d.activadores) ? d.activadores : []).filter((x) => /^[A-Za-z]{3,40}$/.test(String(x))))].sort(), llaves: k, plantillas: mensajes(d.plantillas) }, 200, true);
}
