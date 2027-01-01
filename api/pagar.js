// ═══════════════════════════════════════════════════════════
// 💳 /api/pagar · la página de pago, con la marca de Triggui
// ═══════════════════════════════════════════════════════════
// La cuenta de Stripe es de Trestme, así que las ligas de pago salen con el logo de Trestme. Una sesión de Checkout sí puede
// llevar otra marca (branding_settings): esta función abre la de cada plan con el logo, el nombre, los colores y el idioma de
// Triggui, y contesta su dirección. Lo demás es igual que en la liga de pago: el mismo precio, la misma marca de quién paga
// (client_reference_id «kids-es»…), el teléfono en Completo y Anual, y la misma página de gracias. Por eso /api/stripe y
// /gracias no cambian. (C977, 22 de diciembre de 2026.)
//
//   POST { plan: 'basico'|'completo'|'anual', de: 'adultos-es'|'adultos-en'|'kids-es'|'kids-en' }
//     → 200 { url: 'https://checkout.stripe.com/…' }   ·   cualquier otra cosa → sin url
//
//   GET /seguir, /en/seguir, /kids/seguir y /en/kids/seguir → 303 a la página de pago del Completo: «Quiero seguir», el botón del último lunes gratis de WhatsApp (plantilla triggui_ultimo_lunes) y del robot.
//     Si Stripe no contesta, a los planes. (Go de Badir del 30 de diciembre de 2026, 22:16.)
//
// Quien paga desde otro país ve el precio en su moneda (Adaptive Pricing, igual que en la liga de pago, que siempre lo trae): aquí se
// pide en cada sesión, y no se depende de cómo esté el interruptor de la cuenta. A Trestme le llegan los mismos pesos; la conversión
// la paga quien compra, y /api/stripe sigue leyendo el monto en pesos (el evento trae la moneda del precio). Si un día Stripe no lo
// acepta, la sesión se abre en pesos, en el mismo intento. (Go de Badir del 30 de diciembre de 2026, 17:59.)
//
// Si algo falla o tarda, sitio.js se va a la liga de pago de siempre: nadie se queda sin pagar por esta función.
//
// Variable en Vercel: STRIPE_PAGO_CLAVE, una clave de Stripe con un solo permiso, escribir sesiones de pago (Checkout Sessions).
// La crea y la pega Badir. No se escribe en ningún registro ni sale en ninguna respuesta. Sin ella, contesta 503 y no hace nada.
// ═══════════════════════════════════════════════════════════

const SITIO = 'https://triggui.com';
const VERSION = '2025-09-30.clover';   // la primera con branding_settings; no depende de la versión de la cuenta
const ESPERA_MS = 2500;                // sitio.js espera 3 segundos: esta función se rinde antes
const ESPERA_SEGUIR_MS = 6000;         // en /seguir nadie espera detrás: la página en blanco es del navegador
const POR_MINUTO = 12;                 // por persona y por servidor: alcanza para cambiar de opinión, no para abusar

// Los mismos precios de las tres ligas de pago (leídos en Stripe el 22 de diciembre de 2026).
export const PRECIOS = {
  basico: { precio: 'price_1TW1xJRqE14zWMWPBylPmoMH', valor: '129', telefono: false },
  completo: { precio: 'price_1SoC9pRqE14zWMWPdlvFEt04', valor: '149', telefono: true },
  anual: { precio: 'price_1SoCNTRqE14zWMWPtVU709aS', valor: '1490', telefono: true }
};
const PAGINA = { 'adultos-es': '/', 'adultos-en': '/en/', 'kids-es': '/kids/', 'kids-en': '/en/kids/' };
const MARCA = {   // la noche del sitio, y en Kids la suya; la letra es la más parecida de las que ofrece Stripe
  adultos: { fondo: '#0B0F1A', letra: 'be_vietnam_pro' },
  kids: { fondo: '#141B3A', letra: 'nunito' }
};
// El botón de la casa es blanco sobre lo oscuro y negro sobre lo blanco. En la página de Stripe la columna donde se paga siempre es blanca: ahí, un botón blanco se pierde (se vio el 1 de enero de 2027, C1142).
const BOTON = '#0B0B0D';
// Lo que se lee junto al botón. En inglés dice también lo que llega: el producto de Stripe solo está en español, y si allá cambia lo que dice, aquí también.
const NOTA = {
  es: { todos: 'El cobro sale a nombre de Trestme, la empresa de Triggui. Lo cancelas cuando quieras en «Mi plan».' },
  en: { basico: 'A book every Monday in your inbox, already open: turn the page and it goes on. With its card, its melody and its video. And your Spiral, on any phone. ',
    completo: 'Two books a week in your inbox, Monday and Thursday, already open. And every Monday, on WhatsApp, another one, at the phone you enter here (to stop, text STOP). ',
    anual: 'Everything in Complete for a year, with two months free. WhatsApp goes to the phone you enter here (to stop, text STOP). ',
    kids: { basico: 'A story every Monday in your inbox, already open: turn the page and it goes on. With its card and its melody. And your family\'s Spiral, on any phone. ',
      completo: 'Two stories a week in your inbox, Monday and Thursday, already open. And every Monday, on WhatsApp, another one, at the phone you enter here (to stop, text STOP). ' },
    todos: 'The charge appears as Trestme, the company behind Triggui. Cancel whenever you like in My plan.' }
};

const env = (k) => String(process.env[k] || '').trim();
const json = (cuerpo, status) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
export const claveLista = () => /^(rk|sk)_[A-Za-z0-9_]{20,}$/.test(env('STRIPE_PAGO_CLAVE'));

// Solo desde el propio sitio (o su vista previa en Vercel): el navegador manda Origin en cada POST.
export function deCasa(origen) {
  try { const u = new URL(String(origen || '')); return u.protocol === 'https:' && (/^(www\.)?triggui\.com$/.test(u.hostname) || /^triggui-[a-z0-9-]+\.vercel\.app$/.test(u.hostname)); } catch { return false; }
}

const toques = new Map();
export function deMas(quien, ahora = Date.now()) {
  const v = (toques.get(quien) || []).filter((t) => ahora - t < 60000); v.push(ahora); toques.set(quien, v);
  if (toques.size > 5000) toques.clear();
  return v.length > POR_MINUTO;
}

// Los datos de la sesión, tal como los pide Stripe. null si el plan o la página no existen.
export function sesion({ plan, de, origen = 'triggui.com' } = {}) {
  const p = Object.hasOwn(PRECIOS, String(plan)) ? PRECIOS[plan] : null, pagina = Object.hasOwn(PAGINA, String(de)) ? PAGINA[de] : null;
  if (!p || !pagina) return null;
  const [perfil, idioma] = de.split('-'), m = MARCA[perfil];
  const b = new URLSearchParams({
    mode: 'subscription', 'line_items[0][price]': p.precio, 'line_items[0][quantity]': '1', 'adaptive_pricing[enabled]': 'true',
    client_reference_id: de, locale: idioma === 'en' ? 'en' : 'es-419',
    success_url: `${SITIO}/gracias?plan=${p.valor}&s={CHECKOUT_SESSION_ID}&utm_content=${de}`, cancel_url: `${SITIO}${pagina}#planes`,
    'branding_settings[display_name]': perfil === 'kids' ? 'Triggui Kids' : 'Triggui',
    'branding_settings[logo][type]': 'url', 'branding_settings[logo][url]': `${SITIO}/og/pago-logo.png`,
    'branding_settings[icon][type]': 'url', 'branding_settings[icon][url]': `${SITIO}/og/pago-icono.png`,
    'branding_settings[background_color]': m.fondo, 'branding_settings[button_color]': BOTON,
    'branding_settings[border_style]': 'pill', 'branding_settings[font_family]': m.letra,
    'custom_text[submit][message]': (((perfil === 'kids' && NOTA[idioma].kids) || {})[plan] || NOTA[idioma][plan] || '') + NOTA[idioma].todos,
    'subscription_data[metadata][perfil]': perfil, 'subscription_data[metadata][idioma]': idioma, 'subscription_data[metadata][origen]': origen
  });
  if (p.telefono) b.set('phone_number_collection[enabled]', 'true');
  return b;
}

/** La dirección de la página de pago que abre Stripe, o '' si no contestó o contestó otra cosa. */
async function abreEnStripe(cuerpo, espera) {
  try {
    const plazo = AbortSignal.timeout(espera), abre = async () => { const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', body: cuerpo, signal: plazo,
      headers: { Authorization: 'Bearer ' + env('STRIPE_PAGO_CLAVE'), 'Stripe-Version': VERSION } }); return [r, await r.json().catch(() => ({}))]; };
    let [r, j] = await abre();
    if (!r.ok && /^adaptive_pricing/.test(String((j.error || {}).param || ''))) { console.error('pagar: Stripe no aceptó la moneda de cada país; se abre en pesos'); cuerpo.delete('adaptive_pricing[enabled]'); [r, j] = await abre(); }
    if (r.ok && /^https:\/\/checkout\.stripe\.com\//.test(String(j.url || ''))) return j.url;
    const e = j.error || {};   // qué dijo Stripe, sin su texto: ahí a veces viene parte de la clave
    console.error('pagar: Stripe contestó ' + r.status + ' ' + [e.type, e.code, e.param].filter(Boolean).join(' · '));
  } catch (e) { console.error('pagar: Stripe no contestó a tiempo (' + (e && e.name) + ')'); }
  return '';
}
const quien = (request) => String(request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'nadie';

export async function GET(request) {
  const u = new URL((request || {}).url || SITIO), q = u.searchParams;
  if (q.get('seguir') !== '1' && !/\/seguir\/?$/.test(u.pathname)) return json({ error: 'Se pide con POST.' }, 405);
  // vercel.json dice cuál es; si solo llegara la dirección que tocó la persona, también se entiende
  const de = (q.get('k') === '1' || /\/kids\//.test(u.pathname) ? 'kids' : 'adultos') + '-' + (q.get('i') === 'en' || /^\/en\//.test(u.pathname) ? 'en' : 'es');
  const va = (claveLista() && !deMas(quien(request)) && await abreEnStripe(sesion({ plan: 'completo', de, origen: 'whatsapp' }), ESPERA_SEGUIR_MS)) || SITIO + PAGINA[de] + '?utm_source=whatsapp&utm_medium=seguir#planes';
  return new Response(null, { status: 303, headers: { Location: va, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

export async function POST(request) {
  if (!claveLista()) return json({ error: 'apagada' }, 503);
  if (!deCasa(request.headers.get('origin'))) return json({ error: 'origen' }, 403);
  if (deMas(quien(request))) return json({ error: 'espera' }, 429);
  let pedido; try { pedido = JSON.parse((await request.text()).slice(0, 500)); } catch { pedido = null; }
  const cuerpo = pedido && typeof pedido === 'object' ? sesion({ plan: pedido.plan, de: pedido.de }) : null;
  if (!cuerpo) return json({ error: 'plan' }, 400);
  const url = await abreEnStripe(cuerpo, ESPERA_MS);
  return url ? json({ url }, 200) : json({ error: 'stripe' }, 502);
}
