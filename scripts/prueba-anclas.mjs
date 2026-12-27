// Dónde caen las ligas a los planes, al formulario y a la Espiral en las cuatro páginas (pedido de Badir, 21 de diciembre
// de 2026: «que cuando algún link dirige a los planes el scroll le atine perfectamente»). Antes caía hasta dos pantallas
// arriba en Chrome y en iPhone, porque la página crece después del salto.
//   · Por liga directa (/#planes) y tocando una liga dentro de la página, en teléfono y en computadora.
//   · Con la vitrina lenta (3 segundos): la página crece tarde y el destino no se mueve.
//   · Si la persona se mueve, se suelta; al regresar con «atrás», se queda donde estaba.
// Uso: node scripts/prueba-anclas.mjs [base] [motores]     (sin base, sirve esta carpeta; motores: chromium,webkit,firefox)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url);
const pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
let base = process.argv[2] || '', srv = null;
if (!base) {
  srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(RAIZ, u);
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); base = 'http://127.0.0.1:' + srv.address().port;
}
// Lo que se mide es el título (o la tarjeta del alta): cae entre 8 y 48 bajo la cabecera, en todos los anchos.
const DIRECTAS = [['/', 'planes'], ['/en/', 'planes'], ['/kids/', 'planes'], ['/en/kids/', 'planes'], ['/', 'form'], ['/kids/', 'empieza'], ['/', 'espiral'], ['/', 'libros'], ['/kids/', 'cuentos'], ['/', 'preguntas'], ['/privacy.html', 'terminos']];
const TOQUES = [['/', '.heroe a[href="#form"]', 'form'], ['/', '.fin a[href="#form"]', 'form'], ['/kids/', '.pie a[href="/kids/#planes"]', 'planes'], ['/kids/', '.heroe a[href="#form"]', 'form']];
const donde = id => { const e = document.getElementById(id), t = e.querySelector('.esp') || (e.tagName === 'SPAN' ? e.parentElement : e).querySelector('h2') || document.getElementById('form'); return Math.round(t.getBoundingClientRect().top - document.querySelector('.cab').getBoundingClientRect().bottom); };   // aire bajo la cabecera
const bien = d => d >= 8 && d <= 48;
// Los libros de esta semana, que llegan tarde y cambian el alto de la página: el destino no se mueve.
const NUEVA = (() => { const v = JSON.parse(fs.readFileSync(path.join(RAIZ, 'libros.json'), 'utf8')); v.generado = '2099-01-01'; for (const c of ['adultos', 'kids']) { v[c].libros.shift(); v[c].libros[0].es.tarjeta.dos += ' ' + 'Una idea más larga que la de la semana pasada. '.repeat(14); } return JSON.stringify(v); })();
let n = 0; const ok = t => { n++; console.log('✔ ' + t); };
for (const motor of (process.argv[3] || 'chromium').split(',')) {
  const b = await pw[motor].launch();
  for (const [w, h] of [[390, 844], [1280, 800], [1440, 900]]) {
    const tel = w < 600 && motor !== 'firefox', c = await b.newContext({ viewport: { width: w, height: h }, locale: 'es-MX', isMobile: motor === 'firefox' ? undefined : tel, hasTouch: motor === 'firefox' ? undefined : tel });
    const abre = async (ruta, lento) => { const p = await c.newPage(); await p.route('https://app.triggui.com/vitrina.json', async r => { await new Promise(x => setTimeout(x, lento || 0)); try { await (lento ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: NUEVA }) : r.abort()); } catch {} }); await p.goto(base + ruta, { waitUntil: 'load', timeout: 60000 }); return p; };
    for (const [ruta, id] of DIRECTAS) for (const lento of ruta.includes('privacy') ? [0] : [0, 3000]) {
      const p = await abre(ruta + '#' + id, lento); await p.waitForTimeout(lento + 2600); const d = await p.evaluate(donde, id);
      assert.ok(bien(d), `${motor} ${w}: ${ruta}#${id}${lento ? ' con la vitrina lenta' : ''} queda a ${d} de la cabecera, y va entre 8 y 48`); await p.close();
    }
    for (const [ruta, sel, id] of TOQUES) {
      const p = await abre(ruta); await p.waitForTimeout(400); await p.evaluate(s => document.querySelector(s).click(), sel); await p.waitForTimeout(3200); const d = await p.evaluate(donde, id);
      assert.ok(bien(d), `${motor} ${w}: tocar ${sel} en ${ruta} deja ${id} a ${d}`); await p.close();
    }
    ok(`${motor} ${w}x${h}: ${DIRECTAS.length} ligas directas (también con la vitrina lenta) y ${TOQUES.length} toques caen exactos`);
    if (w === 1280) {
      const p = await abre('/#planes', 3000); await p.waitForTimeout(500); await p.mouse.move(600, 400); await p.mouse.wheel(0, 700); await p.waitForTimeout(700);
      const a = await p.evaluate(() => scrollY); await p.waitForTimeout(3600); const z = await p.evaluate(donde, 'planes'), s = await p.evaluate(() => scrollY);
      assert.ok(z < -300 || Math.abs(s - a) <= 2, `${motor}: la persona bajó y la página la regresó a los planes (${z}; iba en ${a} y quedó en ${s})`);   // Safari no compensa lo que crece arriba: ahí se ve que la página no se movió sola
      await p.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' })); await p.waitForTimeout(400);
      await p.goto(base + '/kids/', { waitUntil: 'load' }); await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(5500);
      const y = await p.evaluate(() => scrollY); assert.ok(Math.abs(y - 300) < 60, `${motor}: al regresar con «atrás» debía quedarse donde estaba (300) y quedó en ${y}`);
      await p.close(); ok(`${motor}: si la persona se mueve, se suelta (iba en ${a}); con «atrás», se queda donde estaba`);
    }
    await c.close();
  }
  await b.close();
}
if (srv) srv.close();
console.log(n + ' pruebas en verde');
