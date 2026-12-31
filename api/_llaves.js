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
/** Meta dice si la llave vale y cuándo vence (0: nunca). */
export const deWhatsApp = (ahora = Date.now()) => noSabe(async () => {
  if (!env('WA_TOKEN')) return false;
  const r = await meta('debug_token?input_token=' + encodeURIComponent(env('WA_TOKEN'))), v = dice(r.status); if (v !== true) return v;
  const d = (await r.json()).data || {}; if (d.is_valid !== true) return false;
  return [d.expires_at, d.data_access_expires_at].every((s) => !s || s * 1000 - ahora > DIAS);
});
/** El número de Triggui: conectado y sin calidad roja. */
export const delNumero = () => noSabe(async () => {
  const llave = env('WA_TOKEN'), id = env('WA_NUMERO_ID'); if (!llave || !id) return false;
  const r = await meta(encodeURIComponent(id) + '?fields=status,quality_rating'), v = dice(r.status); if (v !== true) return v;
  const d = await r.json(); return (!d.status || d.status === 'CONNECTED') && d.quality_rating !== 'RED';
});
export async function llaves() {
  const [claude, github, acciones, whatsapp, numero] = await Promise.all([deClaude(), deGitHub(env('GITHUB_TOKEN')), deGitHub(env('GITHUB_TOKEN_ACTIONS') || env('GITHUB_TOKEN')), deWhatsApp(), delNumero()]);
  return { claude, github, acciones, whatsapp, numero };
}
