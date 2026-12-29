// La página a donde Stripe trae a quien acaba de pagar (/gracias): cada plan, cada perfil y cada idioma dicen lo suyo, la
// sesión de pago no se queda en la dirección ni sale a Google Analytics completa, y la compra se cuenta una sola vez.
// Uso: node scripts/prueba-gracias.mjs [base] [motores]     (sin base, sirve esta carpeta; motores: chromium,webkit,firefox)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url);
const pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
let base = process.argv[2] || '', srv = null;
if (!base) {
  srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(RAIZ, u === '/gracias' ? 'gracias.html' : u);
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); base = 'http://127.0.0.1:' + srv.address().port;
}
const SESION = 'cs_live_a1PRUEBAdeLaSesionDePago0123456789';
let n = 0; const ok = t => { n++; console.log('✔ ' + t); };
const fuente = fs.readFileSync(path.join(RAIZ, 'gracias.html'), 'utf8');
assert.ok(/name="robots" content="noindex/.test(fuente)); assert.ok(!/[—–]/.test(fuente.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')), 'sin rayas largas');
assert.ok(fuente.indexOf('replaceState') < fuente.indexOf('googletagmanager'), 'la dirección se limpia antes de cargar la medición');
for (const motor of (process.argv[3] || 'chromium').split(',')) {
  const b = await pw[motor].launch();
  const c = await b.newContext({ viewport: { width: 320, height: 720 }, locale: 'es-MX' });
  await c.route(/googletagmanager|_vercel|fonts\.g/, r => r.abort());
  const abre = async q => { const p = await c.newPage(); const errores = []; p.on('pageerror', e => errores.push(String(e))); await p.goto(base + '/gracias' + q, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(120);
    const x = await p.evaluate(() => ({ url: location.href, lang: document.documentElement.lang, clase: document.documentElement.className, h1: document.querySelector('h1').innerText, texto: document.querySelector('main').innerText,
      app: document.getElementById('app').getAttribute('href'), espiral: document.getElementById('espiral').getAttribute('href'), plan: document.getElementById('mi-plan').getAttribute('href'), logo: document.getElementById('logo').getAttribute('href'), wa: decodeURIComponent(document.getElementById('ayuda-wa').href), caracol: (document.getElementById('caracol').getAttribute('d') || '').length,
      ancho: document.documentElement.scrollWidth, capa: (window.dataLayer || []).map(a => [].slice.call(a)) }));
    x.compras = x.capa.filter(a => a[0] === 'event' && a[1] === 'purchase').map(a => a[2]); assert.deepStrictEqual(errores, []); return [p, x]; };
  for (const plan of ['129', '149', '1490']) for (const perfil of ['adultos', 'kids']) for (const lang of ['es', 'en']) {
    const id = SESION + plan + perfil + lang, q = `?plan=${plan}&s=${id}&utm_content=${perfil}-${lang}`, cual = `${motor}: ${plan}, ${perfil}, ${lang}`;
    const [p, x] = await abre(q);
    const kids = perfil === 'kids', en = lang === 'en', wa = plan !== '129';
    assert.strictEqual(x.lang, lang, cual); assert.strictEqual(/kids/.test(x.clase), kids, cual); assert.ok(x.clase.startsWith('p' + plan), cual);
    assert.strictEqual(x.h1.replace(/\s+/g, ' '), en ? (kids ? "All set! You're in Triggui Kids." : "All set. You're in Triggui.") : (kids ? '¡Listo! Ya están en Triggui Kids.' : 'Listo. Ya estás en Triggui.'), cual);
    assert.strictEqual(/En tu WhatsApp\n|On your WhatsApp\n/.test(x.texto), wa, cual + ': el paso de WhatsApp solo si su plan lo incluye');
    assert.strictEqual(/jueves|Thursday/.test(x.texto), wa, cual + ': dos por semana solo en el Completo y el Anual');
    assert.strictEqual(/cuento|story/.test(x.texto), kids, cual); assert.strictEqual(/libro|book/.test(x.texto), !kids, cual);
    if (en) assert.ok(!/[áéíóúñ¿¡]|tu |correo/.test(x.texto), cual + ': quedó español en la página en inglés'); else assert.ok(!/\b(the|your|and)\b/i.test(x.texto), cual + ': quedó inglés');
    assert.strictEqual(x.app, 'https://app.triggui.com/' + (kids ? 'kids/' : '') + (en ? '?lang=en' : ''), cual); assert.strictEqual(x.espiral, 'https://app.triggui.com/espiral/' + { 'adultos-es': '', 'adultos-en': '?lang=en', 'kids-es': '?de=kids', 'kids-en': '?de=kids&lang=en' }[perfil + '-' + lang], cual); assert.ok(x.plan.startsWith('https://billing.stripe.com/p/login/'), cual); assert.strictEqual(x.logo, (en ? '/en' : '') + (kids ? '/kids/' : '/'), cual);
    assert.ok(x.wa.startsWith('https://wa.me/5215532394017?text=' + (en ? 'Hi,' : 'Hola,')), cual); assert.ok(x.caracol > 1000, cual);
    assert.ok(x.ancho <= 320, cual + ': se sale de la pantalla (' + x.ancho + ')');
    assert.ok(!x.url.includes('cs_live') && x.url.endsWith(`/gracias?plan=${plan}&de=${perfil}-${lang}`), cual + ': ' + x.url);
    assert.strictEqual(x.compras.length, 1, cual); assert.strictEqual(x.compras[0].value, Number(plan)); assert.strictEqual(x.compras[0].currency, 'MXN'); assert.strictEqual(x.compras[0].items[0].item_variant, perfil);
    assert.strictEqual(x.compras[0].transaction_id, id.slice(-16)); assert.ok(!JSON.stringify(x.capa).includes('cs_live'), cual + ': la sesión completa no va a la medición');
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(80);
    const otra = await p.evaluate(() => [document.querySelector('h1').innerText, (window.dataLayer || []).filter(a => a[1] === 'purchase').length]); assert.deepStrictEqual(otra, [x.h1, 0], cual + ': al recargar dice lo mismo y no cuenta otra compra'); await p.close();
    const [p2, y] = await abre(q); assert.strictEqual(y.compras.length, 0, cual + ': la misma sesión no se cuenta dos veces'); await p2.close();
  }
  ok(`${motor}: los 3 planes, para adultos y para Kids, en español y en inglés (12 versiones), en una pantalla de 320`);
  for (const [q, h1] of [['', 'Listo. Ya estás en Triggui.'], ['?plan=999&s={CHECKOUT_SESSION_ID}&utm_content=otra', 'Listo. Ya estás en Triggui.'], ['?plan=149&utm_content=kids-es"><script>', 'Listo. Ya estás en Triggui.']]) {
    const [p, x] = await abre(q); assert.strictEqual(x.h1.replace(/\s+/g, ' '), h1); assert.strictEqual(x.compras.length, 0); await p.close();
  }
  ok(`${motor}: sin sesión de pago, o con una dirección rara, abre bien y no cuenta ninguna compra`);
  await b.close();
}
if (srv) srv.close();
console.log('Todo en verde: ' + n + ' pruebas.');
