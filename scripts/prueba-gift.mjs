// 🎁 prueba-gift.mjs · Trigguift, en español y en inglés (22 de diciembre de 2026): que diga lo mismo en las dos lenguas, que no
// prometa lo que todavía no existe (precios, existencias, tiempos), que cada botón lleve a WhatsApp con sus palabras y que la caja
// se abra y cambie de idea en los tres motores y en todos los anchos.
// Uso: node scripts/prueba-gift.mjs [motores]     (motores: chromium,firefox,webkit; con «sin» no abre navegador)
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, existsSync, createReadStream } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { REGALO, IDEAS } from '../fuente/gift.mjs';
import { WHATSAPP } from '../fuente/textos.mjs';
import { pideSuLibro } from '../api/wa.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8'), PAG = { es: 'trigguift/index.html', en: 'en/trigguift/index.html' };
let n = 0; const ok = (t) => { n++; console.log('✔ ' + t); };
const visible = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const desescapa = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');

const forma = (x) => Array.isArray(x) ? x.map(forma) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, forma(x[k])])) : typeof x;
assert.deepEqual(forma(REGALO.es), forma(REGALO.en)); assert.deepEqual(Object.keys(REGALO.es.ideas), IDEAS.map((i) => i.id)); ok('las dos lenguas traen las mismas piezas y las seis ideas');

const NUNCA = /\$\s?\d|MXN|env[ií]o (gratis|nacional)|free shipping|piezas? disponibles?|solo \d+ piezas|m[aá]s vendido|best ?seller|certificad|certificate|comercio justo|fair trade|sin intermediarios|artesanos de \d|\d+ estados|cat[aá]logo completo|\busted(es)?\b|—|–|sin tarjeta|bundle|premium|curad[oa]/i;
const CIUDAD = /\b(CDMX|Ciudad de México|Monterrey|Guadalajara|Puebla|Querétaro|Oaxaca|Michoacán|Chiapas|Jalisco|Guanajuato|Mexico City|Talavera)\b/i;
for (const [lang, f] of Object.entries(PAG)) {
  const s = lee(f), v = visible(s), G = REGALO[lang], m = NUNCA.exec(v), c = CIUDAD.exec(v);
  assert.ok(!m, `${f}: promete o dice «${m && v.slice(Math.max(0, m.index - 30), m.index + 40)}»`); assert.ok(!c, `${f}: nombra «${c && c[0]}»`);
  assert.equal((s.match(/<h1[ >]/g) || []).length, 1, f + ': un solo título principal'); assert.ok(s.includes(`<html lang="${lang}">`) && s.includes('<title>' + G.titulo + '</title>'), f + ': idioma y título');
  assert.ok(!/<img(?![^>]*\balt=)/.test(s), f + ': una imagen sin su texto'); assert.ok(!/fonts\.googleapis|cdn\.tailwindcss|unsplash/.test(s), f + ': pide algo a otro dominio');
  for (const u of new Set([...s.matchAll(/(?:src|href)="(\/[^"?#]+\.(?:webp|png|jpg|css|js|woff2))"/g), ...s.matchAll(/(\/trigguift\/img\/[\w-]+\.webp)/g)].map((x) => x[1]))) if (!u.startsWith('/_vercel')) assert.ok(existsSync(join(R, u)), `${f}: falta ${u}`);
  for (const id of ['pausa', 'suena', 'planea', 'empieza', 'cuida', 'tiene']) for (const w of [620, 1000]) assert.ok(existsSync(join(R, `trigguift/img/idea-${id}-${w}.webp`)), `falta la idea ${id}`);
  assert.ok(existsSync(join(R, `og/gift-${lang}.jpg`)) && s.includes(`https://triggui.com/og/gift-${lang}.jpg`), f + ': su imagen para compartir');
  for (const j of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(j[1]);
  const dichos = [...s.matchAll(/href="(https:\/\/wa\.me\/\d+)\?text=([^"]+)"/g)].map((x) => { assert.equal(x[1], WHATSAPP.liga, f + ': otro número'); return decodeURIComponent(desescapa(x[2])); });
  assert.ok(dichos.length >= 12, f + ': faltan botones de WhatsApp'); for (const d of dichos) assert.equal(pideSuLibro(d), null, `«${d}» lo contestaría el libro de la semana, no una persona`);
  for (const { id } of IDEAS) assert.ok(dichos.some((d) => d.includes(G.ideas[id].libro) && d.includes(G.ideas[id].q)), `${f}: el botón de ${id} no dice su idea`);
}
assert.ok(!/[áéíóúñ¿¡]/i.test(visible(lee(PAG.en)).replace('Español', '')), 'la página en inglés trae español');
for (const [f, liga] of [['index.html', '/trigguift/'], ['kids/index.html', '/trigguift/'], ['en/index.html', '/en/trigguift/'], ['en/kids/index.html', '/en/trigguift/']]) assert.deepEqual([...new Set([...lee(f).matchAll(/href="((?:\/en)?\/trigguift\/)"/g)].map((m) => m[1]))], [liga], f + ': manda a la página del otro idioma');
ok('las dos páginas: un título, sin precios ni promesas que no existen, sin ciudades, cada imagen en su lugar y cada botón con sus palabras');

const motores = (process.argv[2] || 'chromium').split(','); if (motores[0] === 'sin') { console.log(`Todo en verde: ${n} pruebas.`); process.exit(0); }
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = join(R, u); if (!f.startsWith(R) || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[extname(f)] || 'application/octet-stream' }); createReadStream(f).pipe(r); });
await new Promise((x) => srv.listen(0, '127.0.0.1', x)); const base = 'http://127.0.0.1:' + srv.address().port;
for (const motor of motores) {
  const b = await pw[motor].launch(motor === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const lang of ['es', 'en']) {
    const ruta = '/' + PAG[lang].replace('index.html', '');
    for (const w of [320, 360, 390, 430, 540, 640, 768, 860, 861, 1024, 1080, 1081, 1280, 1440, 1920]) {
      const tel = w < 600 && motor !== 'firefox', c = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, locale: lang === 'en' ? 'en-US' : 'es-MX', ...(motor === 'firefox' ? {} : { isMobile: tel, hasTouch: tel }) }), p = await c.newPage(), mal = [];
      await c.route(/googletagmanager|google-analytics|_vercel/, (r) => r.abort()); p.on('pageerror', (e) => mal.push(String(e))); p.on('response', (r) => { if (r.status() >= 400) mal.push(r.status() + ' ' + r.url()); });
      await p.goto(base + ruta, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
      const d = await p.evaluate(() => { const an = document.documentElement.clientWidth, sale = [...document.querySelectorAll('main h1,main h2,main h3,main p,main .bt,main summary,main .liga,.cab-in>*,.pie a')].filter((e) => { if (e.closest('.riel') || e.closest('.g-pasos')) return false; const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > an + 1); }).map((e) => e.className + ' ' + e.textContent.trim().slice(0, 40)); return { ancho: document.documentElement.scrollWidth - an, sale, letra: document.fonts.check('800 40px Sansita') }; });
      assert.ok(d.ancho <= 0, `${motor} ${lang} ${w}: se mueve de lado ${d.ancho}`); assert.deepEqual(d.sale, [], `${motor} ${lang} ${w}: algo se sale`); assert.ok(d.letra, 'no cargó su letra'); assert.deepEqual(mal, [], `${motor} ${lang} ${w}`);
      await c.close();
    }
    // La caja: se abre sola, dice la idea, y al tocarla sale otra. Con «menos movimiento», abierta desde el principio.
    for (const calma of [false, true]) {
      const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: calma ? 'reduce' : 'no-preference' }), p = await c.newPage(); await c.route(/googletagmanager|google-analytics|_vercel/, (r) => r.abort());
      await p.goto(base + ruta, { waitUntil: 'load' }); await p.waitForFunction(() => document.querySelector('.g-caja').dataset.estado === 'abierta', null, { timeout: 12000 });
      const uno = (await p.textContent('#g-linea')).replaceAll('\u00a0', ' '); assert.ok(uno.includes(REGALO[lang].ideas.suena.libro), 'la primera idea'); await p.click('.g-caja');
      await p.waitForFunction((t) => document.querySelector('.g-caja').dataset.estado === 'abierta' && document.getElementById('g-linea').textContent.replaceAll('\u00a0', ' ') !== t, uno, { timeout: 12000 }); assert.ok((await p.textContent('#g-linea')).replaceAll('\u00a0', ' ').includes(REGALO[lang].ideas.pausa.libro), 'la segunda idea');
      if (!calma) {   // la liga «Ver ideas», las preguntas y el menú del teléfono
        await p.click('.heroe .bt-s'); await p.waitForTimeout(1800); const y = await p.evaluate(() => Math.round(document.querySelector('#ideas h2').getBoundingClientRect().top - document.querySelector('.cab').getBoundingClientRect().bottom)); assert.ok(y >= 8 && y <= 48, `${motor}: «Ver ideas» cae a ${y}`);
        await p.click('.dudas summary'); assert.ok(await p.isVisible('.dudas details[open] p')); await p.setViewportSize({ width: 390, height: 844 }); await p.click('.cab-menu'); await p.waitForTimeout(500); assert.ok(await p.isVisible('.panel.abierto a[href="#como"]')); await p.click('.panel a[href="#como"]'); await p.waitForTimeout(1800); assert.equal(await p.locator('.panel.abierto').count(), 0);
      }
      await c.close();
    }
  }
  await b.close(); ok(`${motor}: de 320 a 1920 nada se sale, la caja se abre y cambia de idea, y el menú, las ligas y las preguntas funcionan, en los dos idiomas`);
}
srv.close(); console.log(`Todo en verde: ${n} pruebas.`);
