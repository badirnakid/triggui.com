// La página de pago con la marca de Triggui: lo que /api/pagar le pide a Stripe, a quién le contesta y qué hace el botón cuando
// todo sale bien, cuando Stripe falla y cuando tarda. Nada sale a internet: Stripe se imita.
// Uso: NODE_PATH=/opt/npm-tools/node_modules node scripts/prueba-pagar.mjs [motores]      (chromium,webkit,firefox; sin nada, chromium)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import { sesion, deCasa, claveLista, PRECIOS, GET, POST } from '../api/pagar.js';
import { PLANES } from '../fuente/textos.mjs';
import { planDe, marcaDe } from '../api/stripe.js';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let n = 0; const ok = (t) => { n++; console.log('✔ ' + t); };
const DE = ['adultos-es', 'adultos-en', 'kids-es', 'kids-en'], CLAVE = 'rk_live_' + 'PRUEBAprueba0123456789';

// ── lo que se le pide a Stripe
for (const plan of Object.keys(PRECIOS)) for (const de of DE) {
  const s = Object.fromEntries(sesion({ plan, de, color: '#A1B2C3' })), [perfil, idioma] = de.split('-'), cual = plan + ' ' + de;
  const deLaPagina = PLANES.find((p) => p.id === plan); assert.ok(deLaPagina, cual);
  assert.strictEqual(PRECIOS[plan].valor, String(deLaPagina.valor), cual + ': el valor de la página');
  assert.ok(planDe(deLaPagina.valor * 100, 'mxn'), cual + ': /api/stripe conoce ese monto');
  assert.deepStrictEqual(marcaDe(s.client_reference_id), { perfil, idioma }, cual + ': /api/stripe sabe quién paga');
  assert.strictEqual(s.mode, 'subscription'); assert.strictEqual(s['adaptive_pricing[enabled]'], 'true', cual + ': desde otro país, en su moneda'); assert.strictEqual(s['line_items[0][price]'], PRECIOS[plan].precio); assert.strictEqual(s['line_items[0][quantity]'], '1');
  assert.strictEqual(s['phone_number_collection[enabled]'], plan === 'basico' ? undefined : 'true', cual + ': el teléfono, solo si su plan trae WhatsApp');
  assert.strictEqual(s.success_url, `https://triggui.com/gracias?plan=${deLaPagina.valor}&s={CHECKOUT_SESSION_ID}&utm_content=${de}`);
  assert.strictEqual(s.cancel_url, 'https://triggui.com' + { 'adultos-es': '/', 'adultos-en': '/en/', 'kids-es': '/kids/', 'kids-en': '/en/kids/' }[de] + '#planes');
  assert.strictEqual(s.locale, idioma === 'en' ? 'en' : 'es-419'); assert.strictEqual(s['branding_settings[display_name]'], perfil === 'kids' ? 'Triggui Kids' : 'Triggui');
  assert.strictEqual(s['branding_settings[button_color]'], '#0B0B0D', cual + ': la columna donde se paga es blanca, así que el botón va en negro');
  for (const i of ['logo', 'icon']) { const f = new URL(s[`branding_settings[${i}][url]`]); assert.strictEqual(f.origin, 'https://triggui.com'); const bytes = fs.statSync(path.join(RAIZ, f.pathname)).size; assert.ok(bytes > 1000 && bytes < 512 * 1024, i + ' pesa ' + bytes); }
  const nota = s['custom_text[submit][message]']; assert.ok(/Trestme/.test(nota) && nota.length < 1200, cual + ': dice a nombre de quién sale el cobro'); assert.ok(!/[—–]|\btarjeta\b/.test(nota), cual);
  assert.strictEqual(/[áéíóúñ«]/.test(nota), idioma === 'es', cual + ': en su idioma'); if (idioma === 'en') assert.strictEqual(/STOP/.test(nota), plan !== 'basico', cual + ': cómo dejar el WhatsApp');
}
for (const otro of ['', '#FFFFFF', '#55A5E8', 'url(x)', null]) assert.strictEqual(sesion({ plan: 'completo', de: 'kids-es', color: otro }).get('branding_settings[button_color]'), '#0B0B0D', 'el color no se pide desde la página');
for (const [plan, de] of [['999', 'kids-es'], ['completo', 'kids-fr'], ['__proto__', 'kids-es'], ['completo', 'toString'], [undefined, undefined]]) assert.strictEqual(sesion({ plan, de }), null);
ok('los 3 planes, en Kids y adultos y en los dos idiomas: el mismo precio, la misma marca y la misma página de gracias que la liga');

// ── a quién le contesta
const pide = (cuerpo, { origen = 'https://triggui.com', ip = '1.1.1.1' } = {}) => POST(new Request('https://triggui.com/api/pagar', { method: 'POST', headers: Object.assign({ 'x-forwarded-for': ip }, origen ? { origin: origen } : {}), body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) }));
const deVerdad = globalThis.fetch, callado = console.error, dicho = []; let llamadas = [], contesta = null; console.error = (t) => dicho.push(String(t));
globalThis.fetch = async (url, o) => { llamadas.push([url, o]); return contesta(); };
const stripe = (status, j) => () => new Response(JSON.stringify(j), { status, headers: { 'Content-Type': 'application/json' } });
delete process.env.STRIPE_PAGO_CLAVE; assert.strictEqual(claveLista(), false);
assert.strictEqual((await pide({ plan: 'completo', de: 'kids-es' })).status, 503); assert.strictEqual((await GET()).status, 405);
process.env.STRIPE_PAGO_CLAVE = CLAVE; contesta = stripe(200, { url: 'https://checkout.stripe.com/c/pay/cs_live_x' });
assert.strictEqual((await pide({ plan: 'completo', de: 'kids-es' }, { origen: 'https://malo.com' })).status, 403); assert.strictEqual((await pide({ plan: 'completo', de: 'kids-es' }, { origen: '' })).status, 403);
for (const malo of ['', '[]', 'null', '{"plan":"completo"}', '{"plan":"otro","de":"kids-es"}', 'x'.repeat(5000)]) assert.strictEqual((await pide(malo, { ip: '2.2.2.2' })).status, 400, malo.slice(0, 20));
assert.strictEqual(llamadas.length, 0, 'nada de lo anterior llegó a Stripe');
let r = await pide({ plan: 'completo', de: 'kids-es', color: '#112233' }, { ip: '3.3.3.3' }); assert.strictEqual(r.status, 200); assert.deepStrictEqual(await r.json(), { url: 'https://checkout.stripe.com/c/pay/cs_live_x' }); assert.strictEqual(r.headers.get('cache-control'), 'no-store');
assert.strictEqual(llamadas[0][0], 'https://api.stripe.com/v1/checkout/sessions'); assert.strictEqual(llamadas[0][1].headers.Authorization, 'Bearer ' + CLAVE); assert.strictEqual(llamadas[0][1].headers['Stripe-Version'], '2025-09-30.clover'); assert.strictEqual(new URLSearchParams(llamadas[0][1].body).get('client_reference_id'), 'kids-es');
assert.ok(deCasa('https://www.triggui.com') && deCasa('https://triggui-git-pagar-x.vercel.app') && !deCasa('http://triggui.com') && !deCasa('https://triggui.com.malo.com') && !deCasa(null));
for (const falla of [stripe(400, { error: { type: 'invalid_request_error', code: 'x', param: 'branding_settings', message: 'Invalid API Key provided: ' + CLAVE } }), stripe(200, { url: 'https://malo.com/' }), stripe(200, {}), () => new Response('no es json', { status: 500 }), () => { throw new DOMException('tarde', 'TimeoutError'); }]) {
  contesta = falla; r = await pide({ plan: 'anual', de: 'adultos-en' }, { ip: '4.4.4.4' }); assert.strictEqual(r.status, 502); assert.deepStrictEqual(await r.json(), { error: 'stripe' }); }
assert.ok(dicho.length >= 5 && !dicho.join(' ').includes(CLAVE) && !/Invalid API/.test(dicho.join(' ')), 'el registro no trae la clave ni el texto de Stripe');
{ // si Stripe no acepta la moneda de cada país, la misma vuelta abre la sesión en pesos; otro error no se reintenta
  llamadas = []; let v = 0; contesta = () => (v++ ? stripe(200, { url: 'https://checkout.stripe.com/c/pay/cs_live_y' }) : stripe(400, { error: { type: 'invalid_request_error', param: 'adaptive_pricing[enabled]' } }))(); r = await pide({ plan: 'completo', de: 'adultos-en' }, { ip: '6.6.6.6' });
  assert.strictEqual(r.status, 200); assert.strictEqual((await r.json()).url, 'https://checkout.stripe.com/c/pay/cs_live_y'); const cuerpos = llamadas.map((x) => Object.fromEntries(new URLSearchParams(x[1].body))); assert.strictEqual(cuerpos.length, 2); assert.strictEqual(cuerpos[1]['adaptive_pricing[enabled]'], undefined); assert.strictEqual(cuerpos[1].client_reference_id, 'adultos-en'); assert.strictEqual(llamadas[0][1].signal, llamadas[1][1].signal, 'las dos vueltas caben en el mismo plazo');
  llamadas = []; contesta = stripe(400, { error: { type: 'invalid_request_error', param: 'line_items' } }); r = await pide({ plan: 'completo', de: 'adultos-en' }, { ip: '6.6.6.6' }); assert.strictEqual(r.status, 502); assert.strictEqual(llamadas.length, 1); }
contesta = stripe(200, { url: 'https://checkout.stripe.com/c/pay/cs_live_x' }); const estados = []; for (let i = 0; i < 14; i++) estados.push((await pide({ plan: 'basico', de: 'adultos-es' }, { ip: '5.5.5.5' })).status);
assert.deepStrictEqual([...new Set(estados)], [200, 429]); assert.strictEqual(estados.filter((x) => x === 200).length, 12);
{ // «Quiero seguir»: un toque abre la página de pago del Completo, en su idioma y su perfil; si Stripe no contesta, los planes
  const rutas = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8')).rewrites, toca = (ruta, ip, comoVercel = true) => { const d = rutas.find((x) => x.source === ruta); assert.ok(d, ruta); return GET(new Request('https://triggui.com' + (comoVercel ? d.destination : ruta), { headers: { 'x-forwarded-for': ip } })); };
  for (const [ruta, de, planes] of [['/seguir', 'adultos-es', '/'], ['/en/seguir', 'adultos-en', '/en/'], ['/kids/seguir', 'kids-es', '/kids/'], ['/en/kids/seguir', 'kids-en', '/en/kids/']]) for (const comoVercel of [true, false]) {
    llamadas = []; contesta = stripe(200, { url: 'https://checkout.stripe.com/c/pay/cs_live_s' }); r = await toca(ruta, '7.7.7.' + de.length, comoVercel); assert.deepStrictEqual([r.status, r.headers.get('location'), r.headers.get('cache-control'), r.headers.get('x-robots-tag')], [303, 'https://checkout.stripe.com/c/pay/cs_live_s', 'no-store', 'noindex'], ruta);
    const s = Object.fromEntries(new URLSearchParams(llamadas[0][1].body)); assert.deepStrictEqual([llamadas.length, s.client_reference_id, s['line_items[0][price]'], s['phone_number_collection[enabled]'], s['subscription_data[metadata][origen]']], [1, de, PRECIOS.completo.precio, 'true', 'whatsapp'], ruta);
    for (const falla of [stripe(400, { error: { type: 'x' } }), stripe(200, { url: 'https://malo.com/' }), () => { throw new DOMException('tarde', 'TimeoutError'); }]) { contesta = falla; r = await toca(ruta, '8.8.' + de.length + '.' + Number(comoVercel), comoVercel); assert.deepStrictEqual([r.status, r.headers.get('location')], [303, 'https://triggui.com' + planes + '?utm_source=whatsapp&utm_medium=seguir#planes'], ruta + ': nadie se queda sin pagar'); }
  }
  contesta = stripe(200, { url: 'https://checkout.stripe.com/c/pay/cs_live_s' }); llamadas = []; for (let i = 0; i < 14; i++) { r = await toca('/seguir', '9.9.9.9'); assert.strictEqual(r.status, 303); } assert.strictEqual(llamadas.length, 12, 'con freno por persona, y aun así llega a los planes'); assert.ok(/#planes$/.test(r.headers.get('location')));
  assert.strictEqual((await GET(new Request('https://triggui.com/api/pagar'))).status, 405); delete process.env.STRIPE_PAGO_CLAVE; r = await toca('/kids/seguir', '9.9.9.8'); assert.strictEqual(r.headers.get('location'), 'https://triggui.com/kids/?utm_source=whatsapp&utm_medium=seguir#planes'); process.env.STRIPE_PAGO_CLAVE = CLAVE;
  llamadas = []; r = await pide({ plan: 'completo', de: 'kids-es', origen: 'otra cosa' }, { ip: '9.9.9.7' }); assert.strictEqual(new URLSearchParams(llamadas[0][1].body).get('subscription_data[metadata][origen]'), 'triggui.com', 'de dónde vino no lo dice quien pide');
  assert.ok(!dicho.join(' ').includes(CLAVE)); ok('«Quiero seguir»: triggui.com/seguir abre el pago del Completo en su idioma y su perfil; si Stripe no contesta, los planes');
}
globalThis.fetch = deVerdad; console.error = callado;
ok('sin clave, apagada; solo desde el sitio; con freno por persona; y si Stripe falla, no dice nada de la clave');

// ── el botón, en el navegador
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url), pw = require('playwright');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(RAIZ, u); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
await new Promise((ya) => srv.listen(0, '127.0.0.1', ya)); const base = 'http://127.0.0.1:' + srv.address().port;
for (const motor of (process.argv[2] || 'chromium').split(',')) {
  const b = await pw[motor].launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-MX' });
  await c.route(/^https:\/\//, (x) => x.abort()); await c.route(/^https:\/\/(buy|checkout)\.stripe\.com\//, (x) => x.fulfill({ status: 200, contentType: 'text/html', body: '<title>Stripe</title>' }));
  const prueba = async (ruta, plan, modo, prendida = true) => {
    const p = await c.newPage(); const pedidos = []; await p.route('**/api/pagar', async (x) => { pedidos.push(x.request().postDataJSON()); if (modo === 'tarda') return; if (modo === 'cae') return x.abort();
      return x.fulfill(modo === 'bien' ? { status: 200, contentType: 'application/json', body: '{"url":"https://checkout.stripe.com/c/pay/cs_live_1"}' } : modo === 'raro' ? { status: 200, contentType: 'application/json', body: '{"url":"https://malo.com/"}' } : { status: 503, contentType: 'application/json', body: '{"error":"apagada"}' }); });
    await p.goto(base + ruta, { waitUntil: 'load' });
    await p.evaluate((si) => { window.dataLayer = window.dataLayer || []; document.querySelectorAll('a[data-plan]').forEach((a) => { const id = /buy\.stripe\.com\/7s/.test(a.href) ? 'basico' : /buy\.stripe\.com\/8x/.test(a.href) ? 'completo' : 'anual'; if (si) a.setAttribute('data-pagar', id); else a.removeAttribute('data-pagar'); }); }, prendida);
    const a = p.locator('a[data-plan]').nth(['basico', 'completo', 'anual'].indexOf(plan)), liga = await a.getAttribute('href'), t0 = Date.now();
    await a.click(); await p.waitForURL(/stripe\.com/, { timeout: 8000 }); const r = { url: p.url(), liga, pedidos, ms: Date.now() - t0 }; await p.close(); return r; };
  let x = await prueba('/kids/', 'completo', 'bien'); assert.strictEqual(x.url, 'https://checkout.stripe.com/c/pay/cs_live_1'); assert.strictEqual(x.pedidos.length, 1); assert.strictEqual(x.pedidos[0].plan, 'completo'); assert.strictEqual(x.pedidos[0].de, 'kids-es'); assert.ok(!('color' in x.pedidos[0]));
  x = await prueba('/en/', 'anual', 'bien'); assert.strictEqual(x.pedidos[0].de, 'adultos-en'); assert.strictEqual(x.pedidos[0].plan, 'anual');
  ok(`${motor}: un toque abre la página de pago de Triggui, con el plan, el perfil, y el idioma`);
  for (const modo of ['apagada', 'cae', 'raro', 'tarda']) { x = await prueba('/', 'basico', modo); assert.strictEqual(x.url, x.liga, modo + ': se va por la liga de siempre'); assert.ok(x.ms < 5000, modo + ' ' + x.ms); }
  ok(`${motor}: si la función está apagada, se cae, contesta algo raro o tarda, el pago sigue por la liga de siempre`);
  x = await prueba('/', 'completo', 'bien', false); assert.strictEqual(x.url, x.liga); assert.strictEqual(x.pedidos.length, 0);
  ok(`${motor}: sin prenderla, el botón ni le pregunta`);
  await b.close();
}
srv.close();
console.log('Todo en verde: ' + n + ' pruebas.');
