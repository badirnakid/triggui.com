// 🔑 ¿Sirven las llaves del sitio, y les quedan más de tres semanas? Para el vigía de cada mañana, por /api/salud (31 de diciembre de 2026). Contesta sí o no, o nada si no se pudo saber: nunca la llave, ni cuándo vence, ni el
// error. Así una llave que se acaba se cambia con calma, y no el lunes que no salió el WhatsApp.
import { claude } from './_claude.js';
import { version } from './wa.js';
const env = (k) => String(process.env[k] || '').trim(), DIAS = 21 * 864e5;
const trae = (u, o = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(8000) });
/** Lo que dice un código: sirve, no sirve, o no se sabe (una falla de un momento no es una llave vencida). */
const dice = (s) => (s >= 200 && s < 300 ? true : s === 400 || s === 401 || s === 403 ? false : null);
const noSabe = (f) => f().catch(() => null);

/** Un mensaje de una palabra: dice si la llave sirve y si queda saldo. */
export const deClaude = (llave = env('ANTHROPIC_API_KEY')) => noSabe(async () => (llave ? dice((await claude({ model: 'claude-haiku-5-5', max_tokens: 1, messages: [{ role: 'user', content: '.' }], thinking: { type: 'disabled' } }, llave, AbortSignal.timeout(12000))).status) : false));
/** GitHub dice en cada respuesta cuándo vence la llave con que se le pregunta. Sin ese dato, no vence. */
export const deGitHub = (llave, ahora = Date.now()) => noSabe(async () => {
  if (!llave) return false;
  const r = await trae('https://api.github.com/rate_limit', { headers: { Authorization: 'Bearer ' + llave, 'User-Agent': 'triggui-salud', Accept: 'application/vnd.github+json' } }), v = dice(r.status); if (v !== true) return v;
  const t = Date.parse(String(r.headers.get('github-authentication-token-expiration') || '').replace(' UTC', 'Z').replace(' ', 'T')); return Number.isNaN(t) || t - ahora > DIAS;
});
const meta = (ruta) => trae(`https://graph.facebook.com/${version()}/${ruta}`, { headers: { Authorization: 'Bearer ' + env('WA_TOKEN') } });
/** Meta dice si la llave vale, cuándo vence (0: nunca) y para qué cuenta de WhatsApp es. */
const ficha = async () => { const r = await meta('debug_token?input_token=' + encodeURIComponent(env('WA_TOKEN'))); return { v: dice(r.status), d: r.ok ? (await r.json()).data || {} : {} }; };
export const deWhatsApp = (ahora = Date.now(), f = ficha) => noSabe(async () => {
  if (!env('WA_TOKEN')) return false;
  const { v, d } = await f(); if (v !== true) return v; if (d.is_valid !== true) return false;
  return [d.expires_at, d.data_access_expires_at].every((s) => !s || s * 1000 - ahora > DIAS);
});
/** Los mensajes que Meta no tiene aprobados, con su idioma y cómo van («PENDING», «REJECTED», «PAUSED»…): sin ellos, el lunes sale el de siempre. Nada si no se pudo saber. */
export const plantillas = (f = ficha) => noSabe(async () => {
  if (!env('WA_TOKEN')) return null;
  const c = ((await f()).d.granular_scopes || []).find((s) => s && s.scope === 'whatsapp_business_management' && Array.isArray(s.target_ids) && s.target_ids.length); if (!c) return null;
  const r = await meta(encodeURIComponent(c.target_ids[0]) + '/message_templates?fields=name,language,status&limit=250'); if (!r.ok) return null;
  return ((await r.json()).data || []).filter((t) => t && t.status !== 'APPROVED').map((t) => [t.name, t.language, t.status].map((x) => String(x || '').replace(/[^\w]/g, '').slice(0, 60)).join(' ')).sort().slice(0, 40);
});
/** El número de Triggui: conectado y sin calidad roja. */
export const delNumero = () => noSabe(async () => {
  const llave = env('WA_TOKEN'), id = env('WA_NUMERO_ID'); if (!llave || !id) return false;
  const r = await meta(encodeURIComponent(id) + '?fields=status,quality_rating'), v = dice(r.status); if (v !== true) return v;
  const d = await r.json(); return (!d.status || d.status === 'CONNECTED') && d.quality_rating !== 'RED';
});
export async function llaves() {
  const una = env('WA_TOKEN') ? ficha() : null, f = () => una; if (una) una.catch(() => {});   // se pregunta una sola vez
  const [c, g, a, w, n, p] = await Promise.all([deClaude(), deGitHub(env('GITHUB_TOKEN')), deGitHub(env('GITHUB_TOKEN_ACTIONS') || env('GITHUB_TOKEN')), deWhatsApp(Date.now(), f), delNumero(), plantillas(f)]);
  return { llaves: { claude: c, github: g, acciones: a, whatsapp: w, numero: n }, plantillas: p };
}
