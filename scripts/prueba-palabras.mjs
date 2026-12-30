// Las ligas de una palabra (/l/roca) y la puerta al WhatsApp (/whatsapp), sin red. TRIGGUI_APP=<triggui-app> node scripts/prueba-palabras.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import handler from '../api/liga.js'; import { PALABRAS } from '../api/_palabras.js'; import { pideSuLibro } from '../api/wa.js';
const APP = process.env.TRIGGUI_APP || '../triggui-app', libros = JSON.parse(fs.readFileSync(APP + '/public/paginas.json', 'utf8')).libros, kids = JSON.parse(fs.readFileSync(APP + '/public/paginas-kids.json', 'utf8')).libros;
const pide = (query) => { let c = 0, t = ''; const h = {}, res = { setHeader: (k, v) => { h[k.toLowerCase()] = v; }, status(n) { c = n; return this; }, send(x) { t = x; return this; } }; handler({ query }, res); return { c, t, h, va: JSON.parse(/location\.replace\(("[^"]+")\)/.exec(t)[1]), img: /og:image" content="([^"]+)"/.exec(t)[1].replace(/&amp;/g, '&') }; };
let n = 0; const ok = (x, d) => { assert.ok(x, d); n++; };
const P = Object.entries(PALABRAS); ok(P.length >= 50, 'son menos de cincuenta'); ok(new Set(P.map((x) => x[1])).size === P.length, 'un libro repetido');
for (const [w, b] of P) {
  ok(/^[a-z]{2,12}$/.test(w), w + ': la palabra va sin acentos y en minúsculas'); ok(libros[b], w + ': ese libro no está en la app'); ok(!libros[w] && !kids[w], w + ': ya hay un libro con ese nombre');
  const r = pide({ b: w }), u = new URL(r.va); ok(r.c === 200 && u.origin === 'https://app.triggui.com' && u.searchParams.get('libro') === b && u.searchParams.get('hoja') === '1' && u.searchParams.get('de') === 'amigo' && u.searchParams.get('utm_source') === 'linkedin' && u.searchParams.get('utm_campaign') === w, w + ' → ' + r.va);
  ok(r.img === `https://triggui.com/api/hoja?b=${b}&p=1&v=3`, w + ' → ' + r.img); ok(!r.t.includes(libros[b].t), w + ': la vista previa dice cuál es');
}
const otra = pide({ b: 'el-obstaculo-es-el-camino', p: '2' }); ok(otra.va.includes('utm_source=triggui') && otra.va.includes('hoja=2'), 'la de siempre cambió: ' + otra.va); ok(pide({ b: 'sapiens-de-animales-a-dioses' }).img.includes('&p=2&'), 'la de siempre, sin parte, cambió');
ok(pide({ b: 'roca', i: 'en' }).va.includes('libro=roca'), 'en inglés no hay palabras'); ok(pide({ b: 'constructor' }).va.includes('libro=constructor'), 'constructor');
const wa = pide({ w: '1' }); ok(/^https:\/\/wa\.me\/\d{11,15}\?text=Quiero%20mi%20libro$/.test(wa.va), 'la puerta al WhatsApp'); ok(wa.img === 'https://triggui.com/api/hoja?b=' + PALABRAS.roca + '&p=0&c=1&v=3' || wa.img === 'https://triggui.com/api/hoja?b=' + PALABRAS.roca + '&amp;p=0&amp;c=1&amp;v=3', wa.img); ok(!wa.t.includes('undefined'), 'undefined');
ok(pideSuLibro('Quiero mi libro'), 'el robot no entiende lo que trae escrito');
// Al compartirla, LinkedIn sigue cualquier «refresh» y se queda con la tarjeta de donde cae: aquí no hay ninguno, y cada liga dice cuál es su dirección.
const suya = (q, y) => { const t = pide(q).t; ok(!/http-equiv/i.test(t), y + ': trae un refresh'); ok(t.includes(`<link rel="canonical" href="${y}">`) && t.includes(`<meta property="og:url" content="${y}">`), y + ' → ' + (/canonical" href="([^"]+)/.exec(t) || [])[1]); ok(/<body><a href="https:\/\//.test(t), y + ': sin JavaScript no hay a dónde ir'); };
for (const [w] of P) suya({ b: w }, 'https://triggui.com/l/' + w); suya({ w: '1' }, 'https://triggui.com/whatsapp'); const LB = 'el-obstaculo-es-el-camino'; suya({ b: LB }, 'https://triggui.com/l/' + LB); suya({ b: LB, p: '3' }, `https://triggui.com/l/${LB}/3`); suya({ b: LB, p: '3', i: 'en' }, `https://triggui.com/en/l/${LB}/3`); suya({ b: LB, k: '1' }, 'https://triggui.com/kids/l/' + LB); suya({ b: LB, p: '1', k: '1', i: 'en' }, `https://triggui.com/en/kids/l/${LB}/1`); suya({ b: 'roca', i: 'en' }, 'https://triggui.com/en/l/roca');
const v = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).rewrites; ok(v.some((x) => x.source === '/whatsapp' && x.destination === '/api/liga?w=1'), 'vercel.json');
// En Vercel, un archivo le gana a una ruta: si la dirección ya es de una página, la ruta nueva nunca se usa. /wa ya era de la sala de envío.
for (const x of v) { const d = x.source.split('/:')[0].slice(1); for (const f of [d, d + '.html', d + '/index.html']) ok(!fs.existsSync(f), x.source + ' ya es de ' + f); }
console.log(`✔ ${P.length} palabras y la puerta al WhatsApp: ${n} comprobaciones`);
