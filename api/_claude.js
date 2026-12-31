// 🔁 Pedirle algo a Claude, y que no se pare el día que retiren el modelo (31 de diciembre de 2026). Claude retira sus modelos con el tiempo, y uno retirado contesta 404: entonces se pide la lista de los que hay, se
// toma el más nuevo de la misma familia y la petición sale otra vez con lo mínimo que todos aceptan. Es lo mismo que hace ia/ia.cjs en triggui-app. Quien llama recibe la respuesta de fetch, como siempre.
const API = 'https://api.anthropic.com/v1/', VERSION = '2023-06-01', RESPALDO = 'claude-sonnet-5-6';
const familia = (m) => (/haiku|sonnet|opus/.exec(String(m)) || [''])[0];
const relevos = new Map();
export const olvidarRelevos = () => relevos.clear();
const pide = (cuerpo, llave, signal) => fetch(API + 'messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': llave, 'anthropic-version': VERSION }, body: JSON.stringify(cuerpo), signal });

async function busca(modelo, llave) {
  try {
    const r = await fetch(API + 'models?limit=100', { headers: { 'x-api-key': llave, 'anthropic-version': VERSION }, signal: AbortSignal.timeout(4000) });
    if (r.ok) {
      const l = ((await r.json()).data || []).filter((m) => m && m.id && m.id !== modelo).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))), f = familia(modelo);
      const x = (f && l.find((m) => familia(m.id) === f)) || l.find((m) => familia(m.id) === 'sonnet'); if (x) return x.id;
    }
  } catch { /* sin lista: el de respaldo */ }
  return modelo === RESPALDO ? null : RESPALDO;
}
/** La misma petición para el relevo: sin forma de pensar ni esfuerzo, y con más espacio, porque los nuevos piensan antes de escribir y eso cuenta como salida. */
export function conRelevo(cuerpo, modelo) {
  const { thinking: _, ...c } = cuerpo; c.model = modelo; c.max_tokens = Math.max((cuerpo.max_tokens || 0) * 2, 4096);
  if (c.output_config) { const { effort: _e, ...o } = c.output_config; if (Object.keys(o).length) c.output_config = o; else delete c.output_config; }
  return c;
}
export async function claude(cuerpo, llave, signal) {
  if (relevos.get(cuerpo.model)) cuerpo = conRelevo(cuerpo, relevos.get(cuerpo.model));
  const r = await pide(cuerpo, llave, signal); if (r.status !== 404) return r;
  const t = await r.clone().text().catch(() => ''); if (!/not_found_error/.test(t) || !/model/i.test(t)) return r;
  const m = await busca(cuerpo.model, llave); if (!m) return r;
  console.warn(`Claude ya no tiene ${cuerpo.model}; sigo con ${m}.`); relevos.set(cuerpo.model, m);
  return pide(conRelevo(cuerpo, m), llave, signal);
}
