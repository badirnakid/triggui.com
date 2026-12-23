// El sitio abierto dentro de la app de las tiendas (23 de diciembre de 2026). App Store (3.1.1(a)) y Google Play (Pagos, 4) no permiten que
// la app lleve a otro pago, tampoco por una página que se abre adentro; y las dos piden la política de privacidad dentro de la app.
//   · Dentro de la app, cualquier página del sitio regresa a la app: la de Kids, a Kids.
//   · El aviso de privacidad sí se abre: solo el aviso, sin menú, sin pie, sin términos, sin precios y con «Volver», que regresa a donde estaba.
//   · En un navegador normal nada cambia.
// Uso: node scripts/prueba-en-la-app.mjs [motores]     (chromium,webkit,firefox)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url);
const pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; let f = path.join(RAIZ, u); if (!path.extname(f)) f += '.html';
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port;
let n = 0; const ok = (t) => { n++; console.log('✔ ' + t); };
const PUERTA = '<!doctype html><title>la app</title><p>la app</p><a id="aviso" href="' + base + '/privacy">Privacidad</a>';
const mira = (p) => p.evaluate(() => {
  const v = (e) => { if (!e) return false; const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  return { cab: v(document.querySelector('.cab')), pie: v(document.querySelector('.pie')), terminos: v(document.getElementById('terminos')), indice: v(document.querySelector('.indice')), volver: v(document.querySelector('.volver')),
    borrar: v(document.getElementById('borrar')), titulo: v(document.querySelector('h1')), dice: document.querySelector('h1').textContent, h2: v(document.querySelector('#privacidad h2')), texto: document.querySelector('main').innerText,
    ligas: [...document.querySelectorAll('a[href]')].filter(v).map((a) => a.href), correo: document.querySelector('main').innerText.includes('info@trestme.com'), ancho: document.documentElement.scrollWidth - innerWidth };
});
for (const motor of (process.argv[2] || 'chromium').split(',')) {
  const b = await pw[motor].launch();
  for (const dentro of [true, false]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-MX' }); const p = await c.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
    if (dentro) await c.addInitScript(() => { window.ReactNativeWebView = { postMessage() {} }; });
    await c.route((u) => u.origin !== base, (r) => (new URL(r.request().url()).hostname === 'app.triggui.com' && r.request().isNavigationRequest() ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PUERTA }) : r.abort()));
    for (const [pag, app] of [['/', '/'], ['/en/', '/'], ['/kids/', '/kids/'], ['/en/kids/', '/kids/'], ['/trigguift/', '/'], ['/en/trigguift/', '/'], ['/#planes', '/'], ['/kids/#planes', '/kids/'], ['/#form', '/']]) {
      await p.goto('about:blank'); await p.goto(base + pag, { waitUntil: 'commit' }).catch(() => {});
      if (dentro) { await p.waitForURL('https://app.triggui.com' + app, { timeout: 8000 }); ok(`${motor}, en la app: ${pag} regresa a app.triggui.com${app}`); }
      else { await p.waitForLoadState('load'); await p.waitForTimeout(250); assert.ok(p.url().startsWith(base), `${pag} se fue a ${p.url()}`); if (!/trigguift/.test(pag)) assert.ok(await p.locator('#planes').count(), `${pag} sin planes`); ok(`${motor}, en el navegador: ${pag} se queda`); }
    }
    for (const [pag, vuelve, prohibido] of [['/privacy', 'Volver', /\$|MXN|28 días gratis: tu nombre.*\$|Lo cancelas tú/], ['/en/privacy', 'Back', /\$|MXN|You cancel it yourself/]]) {
      await p.goto('https://app.triggui.com/espiral/').catch(() => {}); if (!dentro) await p.goto(base + pag, { waitUntil: 'load' }); else { await p.evaluate((u) => { document.getElementById('aviso').href = u; }, base + pag); await Promise.all([p.waitForURL('**' + pag), p.click('#aviso')]); await p.waitForLoadState('load'); }
      const m = await mira(p); assert.ok(m.titulo && m.borrar, `${pag}: falta el aviso`); assert.ok(m.ancho <= 0, `${pag}: se sale ${m.ancho} px a lo ancho`);
      if (dentro) {
        assert.deepEqual([m.cab, m.pie, m.terminos, m.indice, m.volver], [false, false, false, false, true], `${pag}: ${JSON.stringify(m).slice(0, 200)}`);
        assert.deepEqual(m.ligas, ['https://app.triggui.com/'], `${pag}: en la app la única liga es «${vuelve}»: ni pagos, ni correos que la app no abre`); assert.ok(m.correo, `${pag}: falta el correo, como texto`); assert.deepEqual([m.dice, m.h2], [pag === '/privacy' ? 'Aviso de privacidad' : 'Privacy notice', false], `${pag}: el título`); assert.ok(!prohibido.test(m.texto), `${pag}: enseña ${prohibido.exec(m.texto)}`);
        assert.equal((await p.locator('.volver').innerText()).replace(/^‹\s*/, '').trim(), vuelve); await p.click('.volver'); await p.waitForURL('https://app.triggui.com/espiral/', { timeout: 8000 }); ok(`${motor}, en la app: ${pag} es solo el aviso, sin pagos, y «${vuelve}» regresa`);
      } else { assert.deepEqual([m.cab, m.pie, m.terminos, m.indice, m.volver], [true, true, true, true, false], `${pag} cambió fuera de la app`); assert.ok(m.ligas.some((u) => /billing\.stripe\.com/.test(u)), `${pag}: «Mi plan» sin su liga`); ok(`${motor}, en el navegador: ${pag} igual que siempre`); }
    }
    assert.deepEqual(errores, [], 'errores de la página: ' + errores.join(' · ')); await c.close();
  }
  await b.close();
}
srv.close(); console.log(`🟢 ${n} comprobaciones del sitio dentro y fuera de la app`);
