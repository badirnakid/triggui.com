#!/usr/bin/env node
// Pruebas de /api/wa (el WhatsApp de los lunes) sin red: Meta, GitHub y el Apps Script son dobles.
// Correr: node scripts/prueba-wa.mjs   ·   con TRIGGUI_APP=<ruta de triggui-app> compara también con el Apps Script.
import assert from 'assert';
import { createHmac } from 'crypto';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
process.removeAllListeners('warning'); process.on('warning', () => {});   // desde que hay package.json, Node avisa que el tipo de módulo no está escrito: no es de la prueba

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ENV = {
  WA_VERIFY_TOKEN: 'v'.repeat(40), WA_APP_SECRET: 's'.repeat(32), WA_TOKEN: 'TOKEN-DE-PRUEBA', WA_NUMERO_ID: '123',
  WA_PUENTE_URL: 'https://script.google.com/macros/s/ABC_def-1/exec', WA_PUENTE_CLAVE: 'p'.repeat(40), WA_ESPERA_MS: '1'
};
Object.assign(process.env, ENV);
const wa = await import(path.join(AQUI, '..', 'api', 'wa.js'));
const errores = [];
console.error = (x) => errores.push(String(x));

const LIBRO_A = {
  _slug: 'libro-de-prueba', titulo: 'Libro de prueba', _edicion_numero: 112,
  frases: ['🗺 Primera frase.', '🌓 Segunda\nfrase.', '✋ Tercera.', '🌱 Cuarta.'], frases_en: ['First phrase.', 'Second phrase.'], tarjeta_en: { titulo: 'x' },
  frases_og: ['OG1', 'OG2', 'OG3', 'OG4'], autor: 'Ana Autora', titulo_en: 'Test book', tienda_compra: { tienda: 'casadelibro', url: 'https://casadelibro.com.mx/productos/libro-de-prueba/' },
  _musica: { candidatos: [{ cancion: 'C1', artista: 'A1', pie: 'Pie 1', preview: 'https://x/1' },
    { cancion: 'C2', artista: 'A2', pie: 'Pie 2', preview: 'https://x/2' }, { cancion: 'C3', artista: 'A3', pie: '', preview: null }] },
  _video: { candidatos: [{ id: 'vid1', titulo: 'V1' }, { id: 'vid2', titulo: 'V2' }] }
};
const LIBRO_K = { _slug: 'cuento-de-prueba', titulo: 'Cuento', frases: ['K1', 'K2'],
  _musica: { candidatos: [{ cancion: 'KC', artista: 'KA', pie: 'KP', preview: 'https://k' }] }, _video: { candidatos: [] } };

// C1030: las puertas de verdad (triggui-app/public/puertas.json) si está el repositorio de la app; si no, una de muestra con la misma forma.
const RUTA_PUERTAS = path.join(process.env.TRIGGUI_APP || path.join(AQUI, '..', '..', 'triggui-app'), 'public', 'puertas.json');
const PUERTAS = fs.existsSync(RUTA_PUERTAS) ? JSON.parse(fs.readFileSync(RUTA_PUERTAS, 'utf8')) : { puertas: { clima: { pregunta: '¿Qué clima traes por dentro?', toques: ['Nublado', 'Con mucho viento', 'Soleado'], ecos: ['Con nubes se lee más rico.', 'Que el viento te pase la página.', 'Buen día para abrir algo.'] } }, libros: { 1: [['why-we-sleep', 0]], 2: [['esencialismo', 0]], 3: [['grit', 1, 'og2']] }, reserva: { 1: [], 2: [], 3: [] } };
let llamadas, hayPaginas, faltan, puenteResp, redCaida, catalogoA, puenteLento, metaNo, puertasResp, catalogoPuertas, catalogoCuentos, lunesResp, catalogoApp = [], paginasApp = null;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  llamadas.push({ url, o });
  if (redCaida && o.method === 'HEAD') throw new Error('red');
  if (url.endsWith('contenido_manual.json')) return json({ libros: catalogoA.concat(catalogoPuertas) });
  if (url === 'https://app.triggui.com/puertas.json') return puertasResp ? json(puertasResp) : new Response('', { status: 404 });
  if (url === 'https://app.triggui.com/lunes/paginas.json') return lunesResp ? json(lunesResp) : new Response('', { status: 404 });
  if (url === 'https://app.triggui.com/paginas.json') return paginasApp ? json({ libros: paginasApp }) : new Response('', { status: 404 });
  if (url === 'https://app.triggui.com/catalogo.json') return json({ libros: catalogoApp });
  if (url === 'https://app.triggui.com/videos.json') return json({ 'solo-en-la-app': [['abcdefghijk', 'Su pie.', 'Its line.', 'Un video', 'Un canal', 7]] });
  if (url.endsWith('contenido_kids.json')) return json({ libros: [LIBRO_K].concat(catalogoCuentos) });
  if (o.method === 'HEAD') return new Response(null, { status: (hayPaginas && !faltan.has(url)) ? 200 : 404 });
  if (url.startsWith('https://graph.facebook.com/')) {
    if (metaNo && metaNo(JSON.parse(o.body))) return json({ error: { code: 131009 } }, 400);
    return json({ messages: [{ id: 'wamid.R' }] });
  }
  if (url === ENV.WA_PUENTE_URL) {
    if (puenteLento) throw new Error('tiempo');
    if (typeof puenteResp === 'function') { const r = puenteResp(Object.fromEntries(new URLSearchParams(o.body.toString()))); return r === 'html' ? new Response('<html>error</html>', { status: 200 }) : json(r); }
    return puenteResp === 'html' ? new Response('<html>error</html>', { status: 200 }) : json(puenteResp);
  }
  throw new Error('URL inesperada: ' + url);
};

const firmar = (cuerpo, secreto = ENV.WA_APP_SECRET) => 'sha256=' + createHmac('sha256', secreto).update(cuerpo).digest('hex');
function aviso(value, field = 'messages') {
  return JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field, value: Object.assign({ messaging_product: 'whatsapp', metadata: { phone_number_id: '123' } }, value) }] }] });
}
async function post(cuerpo, firma = firmar(cuerpo)) {
  const cab = firma === null ? {} : { 'x-hub-signature-256': firma };
  const r = await wa.POST(new Request('https://triggui.com/api/wa', { method: 'POST', headers: cab, body: cuerpo }));
  return { status: r.status, texto: await r.text() };
}
let folio = 0;
const boton = (payload, id = 'wamid.IN' + (++folio), from = '5215511111111') => aviso({ messages: [{ from, id, type: 'button', context: { id: 'wamid.T1' }, button: { payload, text: 'x' } }] });
const texto = (body, id = 'wamid.IN' + (++folio), from = '5215511111111') => aviso({ messages: [{ from, id, type: 'text', text: { body } }] });
const deChat = (id, payload = 'wamid.IN' + (++folio), from = '5215511111111') => aviso({ messages: [{ from, id: payload, type: 'interactive', context: { id: 'wamid.T2' }, interactive: { type: 'button_reply', button_reply: { id, title: 'x' } } }] });
const todoAMeta = () => llamadas.filter((l) => l.url.startsWith('https://graph.facebook.com/')).map((l) => JSON.parse(l.o.body));
const esLoDemas = (m) => m.type === 'interactive' && m.interactive.type === 'button' && /^(Este (libro|cuento) también|This (book|story) also)/.test(m.interactive.body.text);
const aMeta = () => todoAMeta().filter((m) => m.status !== 'read' && !esLoDemas(m));   // lo que recibe la persona; «leído y escribiendo…» y lo que también trae su libro (C1094) van aparte
const loDemas = () => todoAMeta().filter(esLoDemas);
const botonesDe = (m) => m.interactive.action.buttons.map((b) => [b.reply.id, b.reply.title]);
const alPuente = () => llamadas.filter((l) => l.url === ENV.WA_PUENTE_URL).map((l) => Object.fromEntries(new URLSearchParams(l.o.body.toString())));
const limpiarLlamadas = () => { llamadas = []; };
function limpiar() {
  lunesResp = null; catalogoApp = []; paginasApp = null; wa.olvidarUltimos(); llamadas = []; hayPaginas = true; faltan = new Set(); puenteResp = { ok: true }; redCaida = false; puenteLento = false; metaNo = null;
  catalogoA = [LIBRO_A]; errores.length = 0; wa.limpiarCache(); wa.olvidarAtendidos(); wa.olvidarPedidos(); puertasResp = PUERTAS; catalogoPuertas = []; catalogoCuentos = [];
}

let pasadas = 0;
async function prueba(nombre, fn) {
  limpiar();
  try { await fn(); pasadas++; console.log('  ✔ ' + nombre); }
  catch (e) { console.log('  ✘ ' + nombre + '\n    ' + (e && e.stack || e)); process.exitCode = 1; }
}

console.log('WhatsApp del lunes · /api/wa');

await prueba('la verificación de Meta: reto con el token correcto, 403 con otro, 503 sin token', async () => {
  const pedir = (t, reto = 'RETO123') => wa.GET(new Request(`https://triggui.com/api/wa?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=${reto}`));
  let r = await pedir(ENV.WA_VERIFY_TOKEN);
  assert.strictEqual(r.status, 200); assert.strictEqual(await r.text(), 'RETO123');
  r = await pedir('otro'); assert.strictEqual(r.status, 403);
  r = await pedir(ENV.WA_VERIFY_TOKEN, '%3Cscript%3E'); assert.strictEqual(r.status, 403);
  process.env.WA_VERIFY_TOKEN = 'corto';
  r = await pedir('corto'); assert.strictEqual(r.status, 503);
  process.env.WA_VERIFY_TOKEN = ENV.WA_VERIFY_TOKEN;
});

await prueba('puerta cerrada sin sus variables; 401 sin firma o con firma de otro secreto', async () => {
  delete process.env.WA_PUENTE_CLAVE;
  assert.strictEqual((await post(boton('tg1|tarjeta|a|libro-de-prueba|es|0|0'))).status, 503);
  process.env.WA_PUENTE_CLAVE = ENV.WA_PUENTE_CLAVE;
  process.env.WA_PUENTE_URL = 'https://otro-sitio.com/exec';
  assert.strictEqual((await post(boton('tg1|tarjeta|a|libro-de-prueba|es|0|0'))).status, 503);
  process.env.WA_PUENTE_URL = ENV.WA_PUENTE_URL;
  const c = boton('tg1|tarjeta|a|libro-de-prueba|es|0|0');
  assert.strictEqual((await post(c, null)).status, 401);
  assert.strictEqual((await post(c, firmar(c, 'x'.repeat(32)))).status, 401);
  assert.strictEqual((await post(c, 'sha256=zz')).status, 401);
  assert.strictEqual(llamadas.length, 0);
});

await prueba('la tarjeta: la imagen con la siguiente frase de pie; después, otra frase del libro y los botones de lo que falta; el botón, anotado', async () => {
  assert.strictEqual((await post(boton('tg1|tarjeta|a|libro-de-prueba|es|1|0'))).status, 200);
  const [pieza, sigue] = aMeta();
  assert.deepStrictEqual(pieza, { messaging_product: 'whatsapp', recipient_type: 'individual', to: '5215511111111', type: 'image',
    image: { link: 'https://app.triggui.com/t/libro-de-prueba/tarjeta.png', caption: '🌓 Segunda frase.' } });
  assert.strictEqual(sigue.interactive.type, 'button');
  assert.strictEqual(sigue.interactive.body.text, '✋ Tercera.\n\n¿Te dieron ganas de abrirlo?');
  assert.deepStrictEqual(botonesDe(sigue).map((b) => b[0]), ['tg2|melodia|a|libro-de-prueba|es|1|0|t|l', 'tg2|video|a|libro-de-prueba|es|1|0|t|l', 'tg2|libro|a|libro-de-prueba|es|1|0|t|l']);
  assert.strictEqual(aMeta().length, 2);
  const p = alPuente()[0];
  assert.deepStrictEqual([p.action, p.clave, p.tipo, p.tel, p.wamid, p.accion, p.slug],
    ['wa_puente', ENV.WA_PUENTE_CLAVE, 'boton', '5215511111111', 'wamid.T1', 'tarjeta', 'libro-de-prueba']);
  const meta = llamadas.find((l) => l.url.startsWith('https://graph.facebook.com/'));
  assert.strictEqual(meta.url, 'https://graph.facebook.com/v26.0/123/messages');
  assert.strictEqual(meta.o.headers.Authorization, 'Bearer TOKEN-DE-PRUEBA');
  const leido = todoAMeta().find((m) => m.status === 'read');
  assert.ok(leido && /^wamid\.IN/.test(leido.message_id) && leido.typing_indicator.type === 'text', 'su mensaje sale leído y ve «escribiendo…»');
});

await prueba('la pieza sale aunque la hoja no conteste', async () => {
  puenteLento = true;
  assert.strictEqual((await post(boton('tg1|video|a|libro-de-prueba|es|0|0'))).status, 200);
  assert.strictEqual(aMeta().length, 2);
});

await prueba('la melodía: con su imagen y su botón a la página exacta; si Meta no lo acepta, el texto con su liga', async () => {
  await post(boton('tg1|melodia|a|libro-de-prueba|es|1|0'));
  assert.deepStrictEqual(aMeta()[0].interactive, { type: 'cta_url', header: { type: 'image', image: { link: 'https://app.triggui.com/t/libro-de-prueba/pieza_og_1.jpg' } },
    body: { text: '🎧 *C2*\nA2\n\nPie 2' }, action: { name: 'cta_url', parameters: { display_text: '🎧 Escucharla', url: 'https://app.triggui.com/t/libro-de-prueba/pieza/1/?w=s&utm_content=lunes' } } });
  assert.ok(llamadas.some((l) => l.o.method === 'HEAD' && l.url === 'https://app.triggui.com/t/libro-de-prueba/pieza/1/'), 'mira la página que manda');
  assert.strictEqual(aMeta()[1].interactive.body.text, '🌱 Cuarta.\n\n¿Con qué sigues?');
  limpiar(); metaNo = (m) => m.type === 'interactive' && m.interactive.type === 'cta_url';
  await post(boton('tg1|melodia|a|libro-de-prueba|es|1|0'));
  assert.deepStrictEqual(aMeta()[1].text, { preview_url: true, body: '🎧 *C2*\nA2\n\nPie 2\nhttps://app.triggui.com/t/libro-de-prueba/pieza/1/?w=s&utm_content=lunes' });
  assert.strictEqual(aMeta()[2].interactive.type, 'button', 'y aun así, cómo seguir');
  limpiar(); faltan = new Set(['https://app.triggui.com/t/libro-de-prueba/pieza/1/', 'https://app.triggui.com/t/libro-de-prueba/pieza_og_1.jpg']);
  await post(boton('tg1|melodia|a|libro-de-prueba|es|1|0'));
  assert.strictEqual(aMeta()[0].interactive.header, undefined, 'sin la imagen no la promete: Meta fallaría después');
  assert.strictEqual(aMeta()[0].interactive.action.parameters.url, 'https://app.triggui.com/t/libro-de-prueba/?w=s&utm_content=lunes&p=1&m=1');
  limpiar(); hayPaginas = false;
  await post(boton('tg1|melodia|a|libro-de-prueba|en|0|0'));
  assert.deepStrictEqual([aMeta()[0].interactive.body.text, aMeta()[0].interactive.action.parameters], ['🎧 *C1*\nA1', { display_text: '🎧 Listen', url: 'https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=lunes&p=1&m=0' }]);
  limpiar(); redCaida = true;
  await post(boton('tg1|melodia|a|libro-de-prueba|es|0|0'));
  assert.ok(aMeta()[0].interactive.action.parameters.url.endsWith('/t/libro-de-prueba/pieza/?w=s&utm_content=lunes'), 'si la red falla, usa la página, como la sala');
});

await prueba('el video: su página exacta dentro de Triggui; YouTube solo si esa página no existe', async () => {
  await post(boton('tg1|video|a|libro-de-prueba|es|0|1'));
  assert.deepStrictEqual(aMeta()[0].interactive, { type: 'cta_url', header: { type: 'image', image: { link: 'https://app.triggui.com/t/libro-de-prueba/video_og_1.jpg' } },
    body: { text: '🎬 *V2*' }, action: { name: 'cta_url', parameters: { display_text: '🎬 Ver el video', url: 'https://app.triggui.com/t/libro-de-prueba/video/1/?w=s&utm_content=lunes' } } });
  limpiar(); faltan = new Set(['https://app.triggui.com/t/libro-de-prueba/video/1/']);
  await post(boton('tg1|video|a|libro-de-prueba|es|0|1'));
  assert.strictEqual(aMeta()[0].interactive.action.parameters.url, 'https://youtu.be/vid2');
  limpiar();
  await post(boton('tg1|video|a|libro-de-prueba|es|0|0'));
  assert.strictEqual(aMeta()[0].interactive.action.parameters.url, 'https://app.triggui.com/t/libro-de-prueba/video/?w=s&utm_content=lunes');
  assert.strictEqual(aMeta()[1].interactive.body.text, 'OG3\n\n¿Te quedaste con ganas de más?');
});

await prueba('de botón en botón: cada paso ofrece solo lo que falta, una frase nueva, y termina en el libro', async () => {
  await post(deChat('tg2|melodia|a|libro-de-prueba|es|0|0|t|l'));
  let [, sigue] = aMeta();
  assert.deepStrictEqual(botonesDe(sigue).map((b) => b[0]), ['tg2|video|a|libro-de-prueba|es|0|0|tm|l', 'tg2|libro|a|libro-de-prueba|es|0|0|tm|l']);
  assert.strictEqual(alPuente()[0].accion, 'melodia');
  limpiar();
  await post(deChat('tg2|video|a|libro-de-prueba|es|0|0|tm|l'));
  assert.deepStrictEqual(botonesDe(aMeta()[1]).map((b) => b[0]), ['tg2|libro|a|libro-de-prueba|es|0|0|tmv|l']);
  limpiar();
  await post(deChat('tg2|libro|a|libro-de-prueba|es|0|0|tmv|l'));
  assert.strictEqual(aMeta().length, 1, 'ya vio todo: no insiste');
  const libro = aMeta()[0].interactive;
  assert.strictEqual(libro.body.text, '📖 *Libro de prueba*, de Ana Autora.\n\nSi ya lo tienes, ábrelo en cualquier página y lee un párrafo. Si todavía no, aquí lo consigues.');
  const u = new URL(libro.action.parameters.url);
  assert.deepStrictEqual([u.origin + u.pathname, Object.fromEntries(u.searchParams)], ['https://app.triggui.com/ir/', { a: 'comprar', t: 'Libro de prueba', te: 'Test book', au: 'Ana Autora',
    tn: 'casadelibro', u: 'https://casadelibro.com.mx/productos/libro-de-prueba/', i: 'es', s: 'libro-de-prueba', o: 'whatsapp' }]);
  assert.strictEqual(alPuente()[0].accion, 'libro');
  limpiar();
  await post(deChat('tg2|libro|a|libro-de-prueba|en|0|0||l'));
  assert.deepStrictEqual(botonesDe(aMeta()[1]).map((b) => b[0].split('|')[1]), ['tarjeta', 'melodia', 'video']);
  assert.ok(/^While you open it:$/.test(aMeta()[1].interactive.body.text), 'sin frase en inglés que no haya visto, solo la pregunta');
});

await prueba('los botones caben en lo que pide Meta, hablan como la persona y cambian de un libro a otro', async () => {
  const titulos = [];
  for (const cat of ['a', 'k']) for (const lang of ['es', 'en']) for (const [accion, lista] of Object.entries(wa.TOQUES[cat][lang])) {
    if (accion === 'video' && cat === 'k') { assert.strictEqual(lista.length, 0); continue; }
    assert.ok(lista.length >= 3 && new Set(lista).size === lista.length, cat + lang + accion);
    titulos.push(...lista);
  }
  for (const d of [{ estado: 'lunes', perfil: 'adultos' }, { estado: 'lunes', perfil: 'kids' }, { estado: 'pausa', perfil: 'kids', hasta: '2027-01-21' }, { estado: 'baja', volveria: true }]) {
    for (const lang of ['es', 'en']) titulos.push(...botonesDe(wa.mensajeAjustes(Object.assign({ lang, puedePerfil: true }, d))).map((b) => b[1]));
  }
  for (const t of titulos) assert.ok(t.length <= 20 && /^\p{Extended_Pictographic}/u.test(t) && !/[—–]|usted/i.test(t), t + ' (' + t.length + ')');
  const de = (slug) => botonesDe(wa.seguir({ accion: 'tarjeta', cat: 'a', slug, lang: 'es', m: 0, v: 0, vistas: '', de: 'l' }, Object.assign({}, LIBRO_A, { _slug: slug }))).map((b) => b[1]).join('|');
  assert.ok(new Set(['el-alquimista', 'juntos', 'open', 'momo', 'nunca-pares', 'martes-con-mi-viejo-profesor'].map(de)).size >= 4, 'no siempre lo mismo');
});

await prueba('sin la pieza pedida lo dice; sin el libro no contesta; un libro recién publicado se encuentra', async () => {
  await post(boton('tg1|melodia|a|libro-de-prueba|es|5|0'));
  assert.strictEqual(aMeta()[0].text.body, 'Esta edición no trae melodía.');
  assert.deepStrictEqual(botonesDe(aMeta()[1]).map((b) => b[0].split('|')[1]), ['tarjeta', 'video', 'libro']);
  limpiar();
  await post(boton('tg1|tarjeta|a|otro-libro|es|0|0'));
  assert.strictEqual(aMeta().length, 0);
  catalogoA = [LIBRO_A, Object.assign({}, LIBRO_A, { _slug: 'otro-libro' })];
  await post(boton('tg1|tarjeta|a|otro-libro|es|0|0'));
  assert.strictEqual(aMeta()[0].image.link, 'https://app.triggui.com/t/otro-libro/tarjeta.png');
});

await prueba('Niños: rutas de Niños, y nunca video', async () => {
  await post(boton('tg1|tarjeta|k|cuento-de-prueba|es|0|0'));
  assert.strictEqual(aMeta()[0].image.link, 'https://app.triggui.com/kids/t/cuento-de-prueba/tarjeta.png');
  assert.strictEqual(aMeta()[0].image.caption, 'K2');
  assert.deepStrictEqual([aMeta()[1].interactive.body.text, botonesDe(aMeta()[1]).map((b) => b[0].split('|')[1])], ['¿Les dieron ganas de abrirlo?', ['melodia', 'libro']]);
  limpiar();
  await post(boton('tg1|video|k|cuento-de-prueba|es|0|0'));
  assert.strictEqual(llamadas.length, 0);
});

await prueba('cargas que no son nuestras no hacen nada', async () => {
  for (const malo of ['', 'Unsubscribe', 'tg2|tarjeta|a|libro-de-prueba|es|0|0', 'tg1|borrar|a|libro-de-prueba|es|0|0',
    'tg1|tarjeta|x|libro-de-prueba|es|0|0', 'tg1|tarjeta|a|../../etc|es|0|0', 'tg1|tarjeta|a|libro-de-prueba|fr|0|0',
    'tg1|tarjeta|a|libro-de-prueba|es|10|0', 'tg1|tarjeta|a|libro-de-prueba|es|0|0|extra', 'tg1|libro|a|libro-de-prueba|es|0|0',
    'tg2|tarjeta|a|libro-de-prueba|es|0|0|x|l', 'tg2|tarjeta|a|libro-de-prueba|es|0|0||z', 'tg2|video|k|cuento-de-prueba|es|0|0||l', 'tga|borrar|es', 'tga|baja', 'tga|baja|fr']) {
    await post(boton(malo)); await post(deChat(malo));
  }
  assert.strictEqual(llamadas.length, 0);
});

await prueba('el mismo aviso dos veces no manda la pieza dos veces', async () => {
  const c = boton('tg1|tarjeta|a|libro-de-prueba|es|0|0', 'wamid.REPETIDO');
  await post(c); await post(c);
  assert.strictEqual(aMeta().length, 2, 'la pieza y cómo seguir, una sola vez');
});

await prueba('«BAJA» y «STOP»: la baja en la hoja y su confirmación', async () => {
  assert.strictEqual((await post(texto('BAJA'))).status, 200);
  assert.deepStrictEqual([alPuente()[0].tipo, alPuente()[0].tel], ['baja', '5215511111111']);
  assert.strictEqual(aMeta()[0].interactive.body.text, 'Listo: por WhatsApp ya no te llega nada más. Gracias por leer con Triggui 💛');
  assert.deepStrictEqual(botonesDe(aMeta()[0]), [['tga|volver|es', '↩️ Fue sin querer']]);
  limpiar(); puenteResp = { ok: true, filas: 1, correo: true };
  await post(deChat('tga|baja|es'));
  assert.deepStrictEqual([alPuente()[0].tipo, aMeta()[0].interactive.body.text.split('\n\n')[1]], ['baja', 'Tu correo sigue igual. Si también lo quieres dejar, la liga está al final de cualquier correo.']);
  limpiar();
  await post(texto(' Stop! '));
  assert.strictEqual(aMeta()[0].interactive.body.text, 'Done: nothing else will reach you on WhatsApp. Thanks for reading with Triggui 💛');
  assert.deepStrictEqual(botonesDe(aMeta()[0]), [['tga|volver|en', '↩️ It was a mistake']]);
  limpiar();
  for (const t of ['baja por favor', 'hola Badir', 'no me llegó', 'Bajaaa']) await post(texto(t));
  assert.strictEqual(llamadas.length, 0);
  assert.strictEqual(wa.palabraDeBaja('Dar de baja'), 'baja');
  assert.strictEqual(wa.palabraDeBaja('BÁJA'), 'baja');
});

await prueba('una baja que no se pudo anotar por una falla pasajera pide a Meta que repita; nunca se confirma sin anotar', async () => {
  for (const falla of [{ result: 'lock_timeout' }, 'html', { ok: false, error: 'clave' }]) {
    limpiar(); puenteResp = falla;
    const c = texto('BAJA', 'wamid.B1');
    assert.strictEqual((await post(c)).status, 500, JSON.stringify(falla));
    assert.strictEqual(aMeta().length, 0);
    assert.ok(errores.some((e) => /Meta reintentará/.test(e)) && !errores.some((e) => /\d{8}/.test(e)), 'deja rastro, sin teléfono');
    puenteResp = { ok: true };
    assert.strictEqual((await post(c)).status, 200, 'cuando Meta repite, ya queda');
    assert.strictEqual(aMeta().length, 1);
  }
  limpiar(); puenteLento = true;
  assert.strictEqual((await post(texto('BAJA'))).status, 500);
});

await prueba('una baja que la hoja no puede marcar (número que no está) no se repite ni se da por hecha: dice que no lo encontró', async () => {
  puenteResp = { ok: false, error: 'sin_fila' };
  assert.strictEqual((await post(texto('baja.'))).status, 200);
  assert.strictEqual(alPuente().length, 1);
  assert.strictEqual(aMeta()[0].text.body, 'No encontré este número en nuestra lista. Si te sigue llegando algo, dinos por aquí y lo quitamos a mano.');
  assert.ok(errores.some((e) => /sin_fila/.test(e)));
});

await prueba('AJUSTES: cómo está cada quien y solo los botones que le sirven', async () => {
  const pide = async (datos, palabra = 'Ajustes') => { limpiar(); puenteResp = datos; await post(texto(palabra)); return aMeta()[0]; };
  let m = await pide({ ok: true, filas: 1, lang: 'es', perfil: 'adultos', estado: 'lunes', hasta: '', correo: true, puedePerfil: true });
  assert.deepStrictEqual([alPuente()[0].tipo, alPuente()[0].tel], ['ajustes', '5215511111111']);
  assert.strictEqual(m.interactive.body.text, 'Cada semana te llega aquí un libro. ¿Qué quieres cambiar?\n\nLo de tu correo se cambia al final de cualquier correo de Triggui.');
  assert.deepStrictEqual(botonesDe(m), [['tga|kids|es', '🧸 Pásame a Kids'], ['tga|pausa|es', '⏸️ Un mes de pausa'], ['tga|baja|es', '👋 Ya no recibirlos']]);
  m = await pide({ ok: true, perfil: 'kids', estado: 'pausa', hasta: '2027-01-21', puedePerfil: false });
  assert.deepStrictEqual([m.interactive.body.text, botonesDe(m).map((b) => b[0])], ['Estás en pausa hasta el 21 de enero. Después, tu libro de la semana vuelve solo.', ['tga|volver|es', 'tga|baja|es']]);
  m = await pide({ ok: true, perfil: 'adultos', estado: 'prueba', correo: true, puedePerfil: true }, 'settings');
  assert.ok(/^Nothing else will reach you on WhatsApp: your free trial continues in your email\./.test(m.interactive.body.text));
  assert.deepStrictEqual(botonesDe(m), [['tga|kids|en', '🧸 Switch to Kids']]);
  m = await pide({ ok: true, perfil: 'adultos', estado: 'baja', volveria: true, puedePerfil: false });
  assert.deepStrictEqual(botonesDe(m), [['tga|volver|es', '↩️ Volver a recibir']]);
  m = await pide({ ok: true, perfil: 'adultos', estado: 'nada', puedePerfil: false });
  assert.strictEqual(m.text.body, 'Por WhatsApp no te llega nada.');
  m = await pide({ ok: false, error: 'sin_fila' });
  assert.ok(/^A este número no le llega nada de Triggui/.test(m.text.body));
  limpiar(); puenteResp = 'html';
  assert.strictEqual((await post(texto('ajustes'))).status, 500, 'falla pasajera: Meta repite');
  assert.strictEqual(aMeta().length, 0);
  assert.deepStrictEqual(['AJUSTES.', 'Ajuste', 'pausa', 'Settings!', 'quiero ajustes', 'cambios'].map(wa.palabraDeAjustes), ['es', 'es', 'es', 'en', '', 'es']);
});

await prueba('la pausa de un mes y «fue sin querer»: se aplican al momento y se dice cómo quedó', async () => {
  puenteResp = { ok: true, filas: 1, estado: 'pausa', hasta: '2027-01-21', cambiadas: 1 };
  await post(deChat('tga|pausa|es'));
  assert.strictEqual(alPuente()[0].tipo, 'pausa');
  assert.deepStrictEqual([aMeta()[0].interactive.body.text, botonesDe(aMeta()[0])], ['Listo: en pausa hasta el 21 de enero. Después, tu libro de la semana vuelve solo.', [['tga|volver|es', '▶️ Seguir ya']]]);
  limpiar(); puenteResp = { ok: true, filas: 1, estado: 'lunes', cambiadas: 1 };
  await post(deChat('tga|volver|es'));
  assert.deepStrictEqual([alPuente()[0].tipo, aMeta()[0].text.body], ['volver', 'Qué bueno. Todo quedó como estaba: tu libro de la semana te sigue llegando por aquí 💛']);
  limpiar(); puenteResp = { ok: true, filas: 1, estado: 'prueba', cambiadas: 1 };
  await post(deChat('tga|volver|en'));
  assert.strictEqual(aMeta()[0].text.body, 'Done, everything is as it was.');
  limpiar(); puenteResp = { result: 'lock_timeout' };
  assert.strictEqual((await post(deChat('tga|pausa|es'))).status, 500);
  assert.strictEqual(aMeta().length, 0, 'nunca se confirma sin anotar');
});

// 28 de diciembre de 2026, dos decisiones de Badir: ni duda ni exageración (12:30), y ninguna condición, reclamo o prisa, que pican el orgullo (12:49); solo lo que es, con un toque de optimismo sano. La misma regla vive en triggui-app (scripts/test-voz.mjs) y en scripts/prueba-sitio.mjs.
await prueba('la voz del robot: ofrece y suelta; sin dudar de sí mismo, sin exagerar, sin condiciones y sin prisa', async () => {
  const NO = /\bno s[eé] si (te|les|lo|la|esto|est[aá]s)\b|\bno (quiero|queremos|quisiera) (ser|molestar|abrumar|insistir|quitarte)\b|\bperd[oó]n(a|ar|en)? (por|que|la)\b|\bdisculpa|\blamentamos\b|\blo sentimos\b|\bojal[aá] (te|les)\b|\besper(o|amos) que (te|les) (guste|sirva)|\b(te|los) extra[ñn]a(mos|ba)|\bsigues ah[ií]\b|\bno te vayas\b|\bqu[eé] (pena|l[aá]stima)\b|\bdejo de escribirte\b|\bno te molesto\b|\bcan't tell if\b|\bnot sure if\b|\bdon't want to (be|bother)\b|\bsorry\b|\bapologi[sz]e|\bhope you (like|enjoy)\b|\bmiss you\b|\bsad to see you\b|\bincre[ií]bles?\b|\bespectacular|\brevolucionari[oa]|\bcambiar[aá] tu vida|\bte va a cambiar la vida|\bgarantizad[oa]|\bamazing\b|\bincredible\b|\blife-changing\b|\bchange your life\b/i,
    PRESION = /\bsi no (me |nos |lo |la )?(contest|respond|toc[ao]|elig|abre|abren|dices|dicen)|\bno (me |nos |lo |la )?(has|han) (contestado|abierto|tocado|le[ií]do|respondido)|\bllevas (\S+ ){0,3}sin\b|\bhace (\S+ ){0,3}que no\b|(?<![\wáéíóúñ])[uú]ltim[ao] (oportunidad|aviso|llamada)|\bno te (lo |la |los |las )?(vayas a )?(pierdas|perder)\b|\bvas a perder\b|\bdate prisa\b|\bap[uú]rate\b|\bs[oó]lo por hoy\b|\bantes de que (se acabe|sea tarde)|\bde lo contrario\b|\btienes que (contestar|responder|elegir|decidir)|\bif you don'?t (answer|reply|respond|tap|choose)|\byou haven'?t (answered|opened|replied|read|tapped)|\blast (chance|call)\b|\bfinal notice\b|\bdon'?t miss\b|\bhurry up\b|\bonly today\b|\bbefore it'?s too late|\bor else\b/i, dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'api'); let vistos = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:"'`\\])\/\/[^\n]*/g, '$1 ').replace(/console\.\w+\([^\n]*/g, ' ');
    for (const m of s.matchAll(/'((?:[^'\\\n]|\\.){4,900})'|"((?:[^"\\\n]|\\.){4,900})"|`((?:[^`\\]|\\.){4,2500})`/g)) { const x = m[1] || m[2] || m[3]; vistos++; const d = NO.exec(x) || PRESION.exec(x); assert.ok(!d, f + ': «' + (d && x.slice(Math.max(0, d.index - 40), d.index + 60)) + '»'); }
  }
  assert.ok(vistos > 800, 'textos vistos: ' + vistos); assert.ok(NO.test('Te escribo cada lunes y no sé si te gusta') && NO.test('No quiero ser ruido') && PRESION.test('Si no contestas, hacemos una pausa') && PRESION.test('Última oportunidad') && !NO.test('Cada lunes, un libro para ti') && !PRESION.test('Si no puedes leerlo ahora, ahí se queda esperando.'));
});

await prueba('los estados: entregado, leído y fallido al puente; «enviado» no', async () => {
  await post(aviso({ statuses: [
    { id: 'wamid.T1', status: 'sent', recipient_id: '5215511111111' },
    { id: 'wamid.T1', status: 'delivered', recipient_id: '5215511111111' },
    { id: 'wamid.T2', status: 'failed', recipient_id: '525522222222', errors: [{ code: 131050, title: 'stopped marketing' }] }] }));
  assert.deepStrictEqual(alPuente().map((p) => [p.tipo, p.wamid, p.estado, p.codigo, p.detalle]), [
    ['estado', 'wamid.T1', 'delivered', '', ''], ['estado', 'wamid.T2', 'failed', '131050', 'stopped marketing']]);
});

await prueba('otro número, otro campo o un JSON roto: 200 y nada más', async () => {
  const otro = JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '999' }, messages: [{ from: '5215511111111', type: 'text', text: { body: 'BAJA' } }] } }] }] });
  assert.strictEqual((await post(otro)).status, 200);
  assert.strictEqual((await post(aviso({ messages: [{ from: '5215511111111', type: 'text', text: { body: 'BAJA' } }] }, 'smb_message_echoes'))).status, 200);
  assert.strictEqual((await post('{roto')).status, 200);
  assert.strictEqual(llamadas.length, 0);
});

await prueba('el puente manda su clave y distingue lo definitivo de lo pasajero', async () => {
  assert.deepStrictEqual(await wa.puente({ tipo: 'baja', tel: '1' }), { ok: true, definitivo: true, error: '', datos: { ok: true } });
  puenteResp = { ok: false, error: 'sin_fila' };
  assert.deepStrictEqual(await wa.puente({ tipo: 'baja', tel: '1' }), { ok: false, definitivo: true, error: 'sin_fila' });
  puenteResp = { result: 'lock_timeout' };
  assert.deepStrictEqual(await wa.puente({ tipo: 'baja', tel: '1' }), { ok: false, definitivo: false, error: 'pasajero' });
  puenteResp = { ok: false, error: 'clave' };
  assert.strictEqual((await wa.puente({ tipo: 'baja', tel: '1' })).definitivo, false);
  puenteResp = 'html';
  assert.deepStrictEqual(await wa.puente({ tipo: 'baja', tel: '1' }), { ok: false, definitivo: false, error: 'red' });
  assert.ok(alPuente().every((p) => p.clave === ENV.WA_PUENTE_CLAVE && p.action === 'wa_puente'));
});

/* ─────────────── C485: user_preferences y message_template_status_update ─────────────── */

const preferencia = (value, wa_id = '5215511111111', ts = '1700000000', category = 'marketing_messages') =>
  aviso({ contacts: [{ wa_id, profile: { name: 'x' } }], user_preferences: [{ wa_id, detail: 'x', category, value, timestamp: ts }] }, 'user_preferences');
function plantilla(value, waba = '102290129340398', time = 1731000000) {
  return JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: waba, time, changes: [{ field: 'message_template_status_update',
    value: Object.assign({ message_template_id: 806312974732579, message_template_name: 'triggui_lunes', message_template_language: 'es_MX',
      message_template_category: 'MARKETING', reason: 'NONE' }, value) }] }] });
}

await prueba('user_preferences: «stop» y «resume» al puente como preferencia; otra categoría, otro valor u otro número, nada', async () => {
  assert.strictEqual((await post(preferencia('stop'))).status, 200);
  assert.strictEqual((await post(preferencia('resume', '15125550101', '1700000001'))).status, 200);
  assert.deepStrictEqual(alPuente().map((p) => [p.tipo, p.tel, p.valor, p.cuando]), [['preferencia', '5215511111111', 'stop', '1700000000'],
    ['preferencia', '15125550101', 'resume', '1700000001']]);
  limpiar();
  await post(preferencia('stop', '5215511111111', '1', 'otra_categoria'));
  await post(preferencia('pause', '5215511111111', '2'));
  const otroNumero = JSON.parse(preferencia('stop', '5215511111111', '3'));
  otroNumero.entry[0].changes[0].value.metadata.phone_number_id = '999';
  await post(JSON.stringify(otroNumero));
  assert.strictEqual(llamadas.length, 0);
  assert.strictEqual(aMeta().length, 0, 'a nadie se le contesta por WhatsApp');
});

await prueba('user_preferences: falla pasajera, 500 y Meta repite; «sin_fila», 200 con rastro; sin teléfono, nada; repetido, una vez', async () => {
  puenteResp = { result: 'lock_timeout' };
  const c = preferencia('stop');
  assert.strictEqual((await post(c)).status, 500);
  assert.ok(errores.some((e) => /preferencia de marketing no se pudo anotar/.test(e)) && !errores.some((e) => /\d{8}/.test(e)), 'rastro sin teléfono');
  puenteResp = { ok: true };
  assert.strictEqual((await post(c)).status, 200, 'cuando Meta repite, ya queda');
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(alPuente().length, 2, 'el mismo aviso ya atendido no vuelve al puente');
  limpiar(); puenteResp = { ok: false, error: 'sin_fila' };
  assert.strictEqual((await post(preferencia('stop'))).status, 200);
  assert.ok(errores.some((e) => /que la hoja no marcó \(sin_fila\)/.test(e)));
  limpiar();
  const sinTel = JSON.parse(preferencia('stop'));
  delete sinTel.entry[0].changes[0].value.user_preferences[0].wa_id;
  sinTel.entry[0].changes[0].value.user_preferences[0].user_id = 'US.13491208655302741918';
  assert.strictEqual((await post(JSON.stringify(sinTel))).status, 200);
  assert.strictEqual(llamadas.length, 0);
  assert.ok(errores.some((e) => /llegó sin teléfono/.test(e)));
});

await prueba('message_template_status_update: plantillas triggui_ y eventos de Meta al puente, con su detalle; lo demás, nada', async () => {
  assert.strictEqual((await post(plantilla({ event: 'PAUSED', other_info: { title: 'FIRST_PAUSE', description: 'Paused\nfor 3 hours.' } }))).status, 200);
  assert.deepStrictEqual(alPuente()[0], { action: 'wa_puente', clave: ENV.WA_PUENTE_CLAVE, tipo: 'plantilla', nombre: 'triggui_lunes',
    evento: 'PAUSED', idioma: 'es_MX', motivo: 'NONE', titulo: 'FIRST_PAUSE', descripcion: 'Paused for 3 hours.', waba: '102290129340398',
    id: '806312974732579', cuando: '1731000000' });
  limpiar();
  await post(plantilla({ event: 'REJECTED', reason: null, message_template_name: 'triggui_bienvenida' }));
  assert.deepStrictEqual([alPuente()[0].nombre, alPuente()[0].evento, alPuente()[0].motivo], ['triggui_bienvenida', 'REJECTED', '']);
  limpiar();
  for (const v of [{ event: 'PAUSED', message_template_name: 'otra_marca' }, { event: 'RARO' }, { event: 'PAUSED', message_template_name: 'Triggui_Lunes' },
    { event: 'PAUSED', message_template_name: 'triggui_' + 'x'.repeat(61) }]) assert.strictEqual((await post(plantilla(v))).status, 200);
  assert.strictEqual(llamadas.length, 0);
  limpiar(); puenteResp = 'html';
  const c = plantilla({ event: 'DISABLED' });
  assert.strictEqual((await post(c)).status, 500, 'falla pasajera: Meta repite');
  puenteResp = { ok: true };
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(alPuente().length, 2, 'el mismo aviso ya atendido no manda otro correo');
  assert.strictEqual(aMeta().length, 0);
});

/* ─────────────── C477: «kids» y «adultos» ─────────────── */

const LIGA_K = 'https://app.triggui.com/kids/t/cuento-de-prueba/?w=s&utm_content=perfil';

const PAGINA_K = 'https://app.triggui.com/kids/?libro=cuento-de-prueba&hoja=2&de=whatsapp&lang=es&utm_source=whatsapp&utm_medium=sala&utm_content=perfil';

await prueba('C477, «kids» y «adultos»: el perfil por el puente y la confirmación con el de esta semana, ya abierto', async () => {
  puenteResp = { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: 'Cuento', liga: LIGA_K };
  assert.strictEqual((await post(texto('Kids'))).status, 200);
  const p = alPuente()[0];
  assert.deepStrictEqual([p.tipo, p.tel, p.perfil, /^wamid\.IN\d+$/.test(p.wamid)], ['perfil', '5215511111111', 'kids', true]);
  assert.deepStrictEqual(aMeta()[0].interactive, { type: 'cta_url', header: { type: 'image', image: { link: 'https://triggui.com/api/hoja?b=cuento-de-prueba&p=2&k=1&v=3' } },
    body: { text: 'Listo, ya están en Triggui Kids. Te abrí un cuento.\n\nPara volver, escribe «adultos».' },
    action: { name: 'cta_url', parameters: { display_text: 'Pasa la página', url: PAGINA_K } } });
  limpiar();
  puenteResp = { ok: true, filas: 1, perfil: 'adultos', lang: 'en', titulo: 'Test book', liga: 'https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil' };
  await post(texto(' adults. '));
  assert.strictEqual(alPuente()[0].perfil, 'adultos');
  assert.deepStrictEqual([aMeta()[0].interactive.body.text, aMeta()[0].interactive.header.image.link, aMeta()[0].interactive.action.parameters.display_text],
    ['Done, you are back on Triggui for adults. I opened a book for you.\n\nFor Triggui Kids, write «kids».', 'https://triggui.com/api/hoja?b=libro-de-prueba&p=2&i=en&v=3', 'Turn the page']);
  const otraVez = puenteResp;
  limpiar(); puenteResp = otraVez; metaNo = (x) => x.type === 'interactive';
  await post(texto('adults'));
  assert.deepStrictEqual([aMeta().length, !!aMeta()[1].interactive.header], [3, false], 'si Meta no acepta la imagen, el botón solo'); assert.ok(aMeta()[2].text.body.endsWith('https://app.triggui.com/?libro=libro-de-prueba&hoja=2&de=whatsapp&lang=en&utm_source=whatsapp&utm_medium=sala&utm_content=perfil'), 'y si tampoco el botón, la liga va en el texto');
  limpiar();
  puenteResp = { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: '', liga: '' };
  await post(texto('niños'));
  assert.deepStrictEqual(aMeta()[0].text, { preview_url: false, body: 'Listo, ya están en Triggui Kids: desde ahora tus libros son para leer con tus niños.\n\nPara volver, escribe «adultos».' });
  limpiar();
  for (const t of ['kids por favor', 'quiero kids', 'adulto mayor', 'kid s']) await post(texto(t));
  assert.strictEqual(llamadas.length, 0, 'una frase más larga la contesta Badir');
  assert.deepStrictEqual(['KIDS', 'Niños', 'Adultos!', 'triggui kids', 'kidz', 'baja'].map(wa.palabraDePerfil), ['kids', 'kids', 'adultos', 'kids', '', '']);
});

await prueba('C477, apagado, sin fila o repetido: no se contesta; una falla pasajera pide a Meta que repita y no confirma sin anotar', async () => {
  for (const r of [{ ok: false, error: 'apagado' }, { ok: false, error: 'sin_fila' }, { ok: true, repetido: true }]) {
    limpiar(); puenteResp = r;
    assert.strictEqual((await post(texto('kids'))).status, 200, JSON.stringify(r));
    assert.strictEqual(alPuente().length, 1);
    assert.strictEqual(aMeta().length, 0, JSON.stringify(r));
  }
  limpiar(); puenteResp = 'html';
  const c = texto('kids', 'wamid.K1');
  assert.strictEqual((await post(c)).status, 500);
  assert.strictEqual(aMeta().length, 0);
  assert.ok(errores.some((e) => /cambio de perfil/.test(e)) && !errores.some((e) => /\d{8}/.test(e)), 'deja rastro, sin teléfono');
  puenteResp = { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: 'Cuento', liga: LIGA_K };
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(aMeta().length, 1);
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(aMeta().length, 1, 'el mismo aviso ya atendido no se confirma dos veces');
});

await prueba('C477, el puente tardó: Meta repite, el Apps Script da la misma respuesta (repetido) y entonces se confirma, una vez', async () => {
  puenteLento = true;
  const c = texto('kids', 'wamid.K2');
  assert.strictEqual((await post(c)).status, 500, 'no alcanzó a esperar: que Meta repita');
  assert.strictEqual(aMeta().length, 0);
  puenteLento = false;
  puenteResp = { ok: true, repetido: true, filas: 1, perfil: 'kids', lang: 'es', titulo: 'Cuento', liga: LIGA_K };
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(aMeta().length, 1, 'la confirmación no se pierde');
  assert.strictEqual(aMeta()[0].interactive.action.parameters.url, PAGINA_K);
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(aMeta().length, 1, 'y no se manda dos veces');
});

// C849 y C1090 · «Quiero mi libro» y «Queremos un cuento»: el de esta semana, ya abierto. Un solo mensaje; sin hoja.
const LIBRO_S = Object.assign({}, LIBRO_A, { _slug: 'libro-de-la-semana', titulo: 'La semana', titulo_en: 'The week', autor: 'Ana Autora' });
const HOJA = (slug, p, mas = '') => 'https://triggui.com/api/hoja?b=' + slug + '&p=' + p + mas + '&v=3';
const APP_EN = (slug, p, { en, kids, de = 'pagina' } = {}) => 'https://app.triggui.com/' + (kids ? 'kids/' : '') + '?libro=' + slug + '&hoja=' + p + '&de=whatsapp&lang=' + (en ? 'en' : 'es') + '&utm_source=whatsapp&utm_medium=sala&utm_content=' + de;
// Lo que dice cada versión: [idioma y catálogo, el mensaje, el botón, el pie de quien lo pide, lo que pide].
const VERSIONES = [
  [{ en: false, kids: false }, 'Te abrí un libro.', 'Pasa la página', '28 días gratis en tu correo: triggui.com', 'Quiero mi libro'],
  [{ en: true, kids: false }, 'I opened a book for you.', 'Turn the page', 'Free for 28 days in your email: triggui.com/en', 'I want my book'],
  [{ en: false, kids: true }, 'Te abrí un cuento.', 'Pasa la página', '28 días gratis en tu correo: triggui.com/kids', 'Queremos un cuento'],
  [{ en: true, kids: true }, 'I opened a story for you.', 'Turn the page', 'Free for 28 days in your email: triggui.com/en/kids', 'We want a story']
];

await prueba('C1090, «Quiero mi libro»: un solo mensaje, su primera página y un botón que cae ahí; no dice cuál libro es; en los dos idiomas y en Kids', async () => {
  for (const [v, dice, boton, pie, pide] of VERSIONES) {
    limpiar(); catalogoA = [LIBRO_S, LIBRO_A]; await post(texto(pide)); const m = aMeta(), slug = v.kids ? 'cuento-de-prueba' : 'libro-de-la-semana'; assert.strictEqual(m.length, 1, pide); const i = m[0].interactive;
    assert.strictEqual(i.type, 'cta_url'); assert.strictEqual(i.header.image.link, HOJA(slug, 2, (v.en ? '&i=en' : '') + (v.kids ? '&k=1' : ''))); assert.strictEqual(i.body.text, dice); assert.deepStrictEqual(i.footer, { text: pie }); assert.ok([...pie].length <= 60 && [...boton].length <= 20);
    assert.deepStrictEqual(i.action.parameters, { display_text: boton, url: APP_EN(slug, 2, { ...v, de: 'quiero' }) }); assert.ok(!/La semana|The week|Ana Autora/.test(JSON.stringify(m)), 'el título se descubre al final');
    const P = { action: 'wa_puente', clave: ENV.WA_PUENTE_CLAVE }; assert.deepStrictEqual(alPuente(), [{ ...P, tipo: 'cuenta', n: '1' }, { ...P, tipo: 'ofrece', tel: '5215511111111' }, { ...P, tipo: 'cuenta', n: '1' }], 'suma sus dos respuestas del mes, sin decir de quién, y pregunta en la hoja si le toca la pregunta');
  }
});
await prueba('C1090, si Meta no acepta la imagen, el mismo botón sin ella; si no acepta el botón, la liga escrita', async () => {
  catalogoA = [LIBRO_S]; metaNo = (m) => m.type === 'interactive' && !!m.interactive.header; await post(texto('Quiero mi libro')); let m = aMeta(); assert.strictEqual(m.length, 2); assert.ok(!m[1].interactive.header && m[1].interactive.type === 'cta_url' && m[1].interactive.footer);
  limpiar(); catalogoA = [LIBRO_S]; metaNo = (m) => m.type === 'interactive'; await post(texto('Quiero mi libro')); m = aMeta().pop(); assert.strictEqual(m.type, 'text'); assert.strictEqual(m.text.body, 'Te abrí un libro.\n' + APP_EN('libro-de-la-semana', 2, { de: 'quiero' }));
});
await prueba('C1090, los botones de los mensajes de antes siguen contestando: «Al principio», «Casi al final», «Uno para niños» y «Uno para mí»', async () => {
  catalogoA = [LIBRO_S]; const c = deChat('tp2|4|quiero|libro-de-la-semana', 'wamid.DONDE'); await post(c); await post(c); let m = aMeta(); assert.strictEqual(m.length, 1, 'una sola vez'); assert.strictEqual(m[0].interactive.body.text, 'Te abrí un libro.');
  limpiar(); catalogoA = [LIBRO_S]; await post(deChat('tg2|tarjeta|k|cuento-de-prueba|es|0|0||q')); m = aMeta(); assert.strictEqual(m.length, 1); assert.strictEqual(m[0].interactive.body.text, 'Te abrí un cuento.'); assert.strictEqual(m[0].interactive.header.image.link, HOJA('cuento-de-prueba', 2, '&k=1'));
  limpiar(); catalogoA = [LIBRO_S]; await post(deChat('tg2|tarjeta|a|libro-de-la-semana|en|0|0||q')); assert.strictEqual(aMeta()[0].interactive.body.text, 'I opened a book for you.');
  limpiar(); catalogoA = [LIBRO_S]; await post(deChat('tg2|melodia|a|libro-de-la-semana|es|0|0|t|q')); assert.ok(aMeta()[0].interactive.action.parameters.url.endsWith('?w=s&utm_content=quiero'), 'se mide como «quiero»'); assert.strictEqual(alPuente().length, 0, 'y sus toques no se anotan');
});

// C1094 · su video, su melodía y otro libro (encargo de Badir del 29 de diciembre de 2026, 08:23)
const LUNES_S = { v: 1, adultos: ['libro-de-la-semana', 'libro-de-prueba', 'otro-mas', 'uno-mas'], kids: ['cuento-de-prueba', 'cuento-dos'], video: ['libro-de-prueba'], melodia: ['libro-de-la-semana', 'libro-de-prueba', 'otro-mas', 'uno-mas'], melodia_kids: ['cuento-de-prueba', 'cuento-dos'] };
const mas = (slug) => Object.assign({}, LIBRO_A, { _slug: slug });
await prueba('C1094, medio minuto después de su libro llegan en botones su video, su melodía y otro libro: una línea, sin preguntar nada; en Kids, sin video; en los dos idiomas', async () => {
  for (const [v, dice, otro, pide] of [[{}, 'Este libro también se ve y se oye.', '📖 Otro libro', 'Quiero mi libro'], [{ en: true }, 'This book also comes with a video and a melody.', '📖 Another book', 'I want my book'], [{ kids: true }, 'Este cuento también se oye.', '📖 Otro cuento', 'Queremos un cuento'], [{ kids: true, en: true }, 'Este cuento también se oye.', '📖 Otro cuento', 'We want a story']]) {
    limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A, mas('otro-mas')]; await post(texto(pide)); const m = loDemas(); assert.strictEqual(m.length, 1, pide); assert.ok(esLoDemas(todoAMeta().filter((x) => x.status !== 'read').at(-1)), 'va al final'); assert.strictEqual(m[0].interactive.body.text, dice); const b = botonesDe(m[0]), k = v.kids ? 'k' : 'a', slug = v.kids ? 'cuento-de-prueba' : 'libro-de-la-semana', l = v.en && !v.kids ? 'en' : 'es';
    assert.deepStrictEqual(b.map((x) => x[0].split('|').slice(0, 3).join('|')), (v.kids ? [] : ['tg2|video|a']).concat('tg2|melodia|' + k, 'tg2|tarjeta|' + k)); assert.ok(b.slice(0, -1).every((x) => x[0].split('|')[3] === slug && x[0].split('|')[4] === l), JSON.stringify(b)); assert.strictEqual(b.at(-1)[1], otro); assert.notStrictEqual(b.at(-1)[0].split('|')[3], slug, 'otro, no el mismo'); assert.ok(b.every((x) => [...x[1]].length <= 20 && x[0].length <= 256 && wa.leerCarga(x[0]))); assert.ok(!/[?¿]/.test(dice));
  }
  // Ese libro sin video: solo su melodía. Sin nada, no llega nada. Y si la lista de los lunes no se pudo leer, sin «otro».
  limpiar(); lunesResp = LUNES_S; catalogoA = [Object.assign({}, LIBRO_S, { _video: { candidatos: [] } })]; await post(texto('Quiero mi libro')); assert.strictEqual(loDemas()[0].interactive.body.text, 'Este libro también se oye.'); limpiar(); catalogoA = [Object.assign({}, LIBRO_S, { _video: null, _musica: null })]; lunesResp = LUNES_S; await post(texto('Quiero mi libro')); assert.strictEqual(loDemas().length, 0); assert.strictEqual(aMeta().length, 1);
  limpiar(); catalogoA = [LIBRO_S]; await post(texto('Quiero mi libro')); assert.deepStrictEqual(botonesDe(loDemas()[0]).map((x) => x[0].split('|')[1]), ['video', 'melodia']);
});
await prueba('C1094, sus botones contestan: el video y la melodía de ese libro; «Otro libro» abre otro, hasta tres al día, y a la cuarta dice que por hoy ya van tres', async () => {
  lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A, mas('otro-mas'), mas('uno-mas')]; await post(texto('Quiero mi libro')); const b = botonesDe(loDemas()[0]); await post(deChat(b[0][0])); let m = aMeta(); assert.ok(m[1].interactive.action.parameters.url.startsWith('https://app.triggui.com/t/libro-de-la-semana/video/?w=s'), JSON.stringify(m[1])); await post(deChat(b[1][0])); assert.ok(aMeta().some((x) => /\/t\/libro-de-la-semana\/pieza\//.test(JSON.stringify(x))));
  const vistos = ['libro-de-la-semana'], abiertos = () => aMeta().filter((x) => x.interactive && x.interactive.type === 'cta_url' && /[?]libro=/.test(x.interactive.action.parameters.url)).map((x) => /libro=([a-z-]+)/.exec(x.interactive.action.parameters.url)[1]); for (let i = 0; i < 2; i++) { const o = botonesDe(loDemas().at(-1)).at(-1); assert.strictEqual(o[1], '📖 Otro libro'); await post(deChat(o[0])); const a = abiertos().at(-1); assert.ok(!vistos.includes(a), 'nunca el mismo'); vistos.push(a); }
  assert.strictEqual(abiertos().length, 3); assert.ok(!botonesDe(loDemas().at(-1)).some((x) => /Otro/.test(x[1])), 'con tres, ya no ofrece otro'); await post(deChat('tg2|tarjeta|a|uno-mas|es|0|0||q')); assert.strictEqual(abiertos().length, 3); assert.strictEqual(aMeta().at(-1).text.body, 'Por hoy ya van tres. Mañana hay más, y en la app siempre: app.triggui.com');
});
await prueba('C1094, con la palabra sola: «video», «su melodía», «otro»; la de su último libro o, si no consta, la del de esta semana; una frase más larga le llega a Badir', async () => {
  const si = [['video', 'video', ''], ['Video!', 'video', ''], ['quiero el video', 'video', 'es'], ['su video porfa', 'video', 'es'], ['melodía', 'melodia', 'es'], ['ponme la música', 'melodia', 'es'], ['the video', 'video', 'en'], ['its melody please', 'melodia', 'en'], ['otro', 'otro', 'es'], ['Quiero otro libro', 'otro', 'es'], ['another one', 'otro', 'en']]; for (const [t, accion, lang] of si) { const r = wa.pidePieza(t); assert.deepStrictEqual([r && r.accion, r && r.lang], [accion, lang], t); }
  assert.deepStrictEqual([wa.pidePieza('otro cuento').kids, wa.pidePieza('otro libro').kids, wa.pidePieza('otro').kids, wa.pidePieza('another story').kids], [true, false, undefined, true]); for (const t of ['hola', 'el video no abre', 'no me gusta la música', 'otro día', 'video de mi boda', 'mandé otro correo', '¿tienen otro plan?', '']) assert.strictEqual(wa.pidePieza(t), null, t);
  lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; await post(texto('video')); assert.ok(aMeta()[0].interactive.action.parameters.url.startsWith('https://app.triggui.com/t/libro-de-la-semana/video/'), 'el de esta semana'); limpiar(); lunesResp = LUNES_S; catalogoA = [Object.assign({}, LIBRO_S, { _video: null }), LIBRO_A]; await post(texto('video')); assert.ok(aMeta()[0].interactive.action.parameters.url.startsWith('https://app.triggui.com/t/libro-de-prueba/video/'), 'si ese no trae, el de otro que sí');
  limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; await post(texto('Queremos un cuento')); await post(texto('melodía')); assert.ok(/kids\/t\/cuento-de-prueba\/pieza/.test(JSON.stringify(aMeta().at(-2))) || /kids\/t\/cuento-de-prueba\/pieza/.test(JSON.stringify(aMeta().at(-1))), 'la del último que se le abrió'); await post(texto('video')); assert.ok(!/video/.test(JSON.stringify(aMeta().at(-1).interactive.action.parameters || {})), 'en Kids no hay video');
  limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; await post(texto('otro libro')); assert.strictEqual(aMeta().length, 1); assert.strictEqual(aMeta()[0].interactive.body.text, 'Te abrí un libro.'); limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S]; for (let i = 0; i < 5; i++) await post(texto('melodía')); assert.strictEqual(aMeta().filter((x) => x.interactive && x.interactive.type === 'cta_url').length, 3, 'tres al día');
});
await prueba('C1094, un libro que está en la app y no en el catálogo del correo también manda su video y su melodía', async () => {
  const L = Object.assign({}, LIBRO_A, { _slug: 'solo-en-la-app' }); delete L._video; catalogoApp = [L]; await post(boton('tg1|video|a|solo-en-la-app|es|0|0')); const m = aMeta(); assert.strictEqual(m[0].interactive.action.parameters.url, 'https://app.triggui.com/t/solo-en-la-app/video/?w=s&utm_content=lunes'); assert.strictEqual(m[0].interactive.body.text, '🎬 *Un video*\nUn canal · 7 min\n\nSu pie.'); assert.ok(m[1], 'y después, lo que falta por ver');
  limpiar(); catalogoApp = [L]; await post(boton('tg1|melodia|a|solo-en-la-app|es|0|0')); assert.ok(aMeta()[0].interactive.action.parameters.url.startsWith('https://app.triggui.com/t/solo-en-la-app/pieza/')); limpiar(); await post(boton('tg1|video|a|no-esta-en-ninguno|es|0|0')); assert.strictEqual(aMeta().length, 0);
});
await prueba('C849, las frases que la piden y las que no', async () => {
  const si = ['Quiero mi libro', 'quiero mi libro 📚', 'Hola, quiero mi libro!', 'QUIERO MI LIBRO DE LA SEMANA', 'Quiero un libro porfa',
    '¡Hola! Quiero que el libro me encuentre', 'quiero que el libro me encuentre.'];
  const no = ['quiero mi libro de cocina', 'no quiero mi libro', 'hola', 'libro', '¿cuánto cuesta?', 'quiero mi libro y mi factura'];
  for (const f of si.concat('Quiero mi primer libro')) assert.deepStrictEqual(wa.pideSuLibro(f), { lang: 'es', kids: false }, f);
  for (const f of ['Queremos un cuento', 'Hola, queremos nuestro primer cuento!', 'quiero un cuento porfa', 'Queremos el cuento de esta semana']) assert.deepStrictEqual(wa.pideSuLibro(f), { lang: 'es', kids: true }, f);
  for (const f of no.concat('queremos un cuento de terror', 'cuento contigo', 'quiero contarte un cuento')) assert.strictEqual(wa.pideSuLibro(f), null, f);
  for (const f of ['I want my book', 'I want my first book', 'Hi, I want a book of the week please']) assert.deepStrictEqual(wa.pideSuLibro(f), { lang: 'en', kids: false }, f);
  for (const f of ['We want a story', 'we want our first story please']) assert.deepStrictEqual(wa.pideSuLibro(f), { lang: 'en', kids: true }, f);
  // los comandos del chat, con su diagonal
  for (const [f, lang, kids] of [['/libro', 'es', false], ['/Libro ', 'es', false], ['/cuento', 'es', true], ['/book', 'en', false], ['/story', 'en', true]]) assert.deepStrictEqual(wa.pideSuLibro(f), { lang, kids }, f);
  assert.strictEqual(wa.palabraDeAjustes('/ajustes'), 'es'); assert.ok(wa.palabraDeBaja('/baja')); for (const f of ['/libro roto', '/libros', 'cuento']) assert.strictEqual(wa.pideSuLibro(f), null, f);
  await post(texto('¿cuánto cuesta el libro de Rafa?'));
  assert.strictEqual(aMeta().length, 0, 'una frase distinta le llega a Badir');
});

// C1100 · «Hola» y «¿cuánto cuesta?»: quien llega por primera vez no se queda esperando.
await prueba('C1100, las frases que saludan, las que preguntan cuánto cuesta y las que son para Badir', async () => {
  for (const f of ['Hola', 'hola!', 'Holaaa 👋', '¡Hola! ¿Qué tal?', 'Buenas tardes', 'hola buenas noches', 'Hola Triggui', 'info', 'Hola, quiero más información por favor', 'Me das informes', '¿Qué es Triggui?', 'Hola, ¿qué es esto?', '¿Cómo funciona?']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['es', ''], f);
  for (const f of ['Hi', 'Hello there!', 'hey', 'Good morning', 'What is Triggui?', 'Hi, what is this?', 'How does it work?']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['en', ''], f);
  for (const f of ['Precio', 'precios?', '¿Cuánto cuesta?', 'Hola, ¿cuánto cuesta?', 'Buenas tardes, qué precio tiene', 'cuanto sale al mes', '¿Cuánto cuesta Triggui?', 'Planes', 'los planes', '¿Cuáles son los planes?', 'Quiero suscribirme', '¿Cómo me suscribo?', '¿cómo pago?', 'quiero el plan completo', 'costo por favor']) assert.deepStrictEqual([wa.preguntaCuanto(f), wa.saluda(f)], ['es', ''], f);
  for (const f of ['Price', 'How much?', 'How much does it cost?', 'Hi, how much is it?', 'plans please', 'How do I subscribe?']) assert.deepStrictEqual([wa.preguntaCuanto(f), wa.saluda(f)], ['en', ''], f);
  for (const f of ['Hola Badir', 'Hola, soy Ana', 'hola tengo un problema con mi pago', 'ya pagué', 'no me llegó el libro', 'gracias', 'ok', '👍', '', '¿cuánto cuesta el libro de Rafa?', 'quiero pagar con OXXO', 'cancelar mi plan', 'mi plan', 'cuánto cuesta el envío', 'información de mi cuenta', 'como estas', 'price of the book', 'hi it is Ana', 'no quiero suscribirme', 'cambiar de plan']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['', ''], f);
  for (const f of ['Hola, quiero mi libro!', 'video', 'otro', 'ajustes', 'baja', 'kids', 'BAJA por favor']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['', ''], f + ': ya tiene su respuesta');
});
await prueba('C1100, al «hola» se le abre un libro, una vez al día; con «Quiero mi libro» le toca el suyo', async () => {
  catalogoA = [LIBRO_S]; await post(texto('Hola')); let m = aMeta(); const i = m[0].interactive; assert.strictEqual(i.type, 'cta_url'); assert.strictEqual(i.body.text, '¡Hola! Triggui te da un pedacito de un libro en treinta segundos. Este ya está abierto.'); assert.strictEqual(i.action.parameters.display_text, 'Pasa la página'); assert.strictEqual(i.footer.text, '28 días gratis en tu correo: triggui.com');
  const van = m.length; await post(texto('hola')); await post(texto('Buenas tardes')); assert.strictEqual(aMeta().length, van, 'a su segundo saludo del día no se le repite'); await post(texto('Quiero mi libro')); assert.ok(aMeta().length > van, 'si lo pide, sí'); assert.strictEqual(aMeta()[van].interactive.body.text, 'Te abrí un libro.');
  limpiar(); catalogoA = [LIBRO_S]; await post(texto('Hello!')); assert.strictEqual(aMeta()[0].interactive.body.text, 'Hi! Triggui gives you a little piece of a book in thirty seconds. This one is already open.');
  limpiar(); catalogoA = []; await post(texto('Hola')); assert.strictEqual(aMeta().length, 0, 'sin catálogo no contesta: le llega a Badir');
});
// C1107 · Quien llega de un anuncio o de un video casi nunca escribe «hola»: escribe lo que la aplicación le pone, o una foto. De doce primeros mensajes comunes, siete se quedaban sin respuesta (30 de diciembre de 2026).
await prueba('C1107, lo que escribe quien llega de un anuncio o de un video también se contesta', async () => {
  for (const f of ['Hola, ¿me das más información sobre esto?', '¡Hola! ¿Me pueden dar más información?', 'Me interesa', 'me interesa, gracias', 'Hola, estoy interesada', 'Quiero saber más', 'Quisiera saber más de Triggui por favor', 'Vi su anuncio', 'Hola, vi tu video en Instagram', 'Vengo de TikTok'.replace('de TikTok', 'del video').replace('del', 'de el'), 'Más detalles', '👋', '👋🏽']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['es', ''], f);
  for (const f of ['Hello! Can I get more info on this?', 'Can I get more info on this?', "I'm interested", 'tell me more about this', 'more information please']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['en', ''], f);
  for (const f of ['no me interesa', 'ya no me interesa, gracias', 'información de mi cuenta', 'quiero saber más de mi pago', 'vi un error en el video', '👍', '😂', '🙏']) assert.deepStrictEqual([wa.saluda(f), wa.preguntaCuanto(f)], ['', ''], f + ': es para Badir');
});
await prueba('C1107, a quien llega de un anuncio se le contesta siempre, y se le abre el mismo libro del anuncio', async () => {
  const REF = { source_type: 'ad', source_id: '1', source_url: 'https://fb.me/x', headline: 'Triggui', body: 'Hay un gato en una caja. Pasa la página.' }, G = Object.assign({}, LIBRO_S, { _slug: 'el-del-gato', _edicion_numero: 1 }), llega = (x, ref = REF) => aviso({ messages: [{ from: '5215522222222', id: 'wamid.AN' + Math.random(), type: 'text', text: { body: x }, referral: ref }] });
  const P = { 'el-del-gato': { p: ['Hay un gato en una caja.', 'Dos.'], P: ["There's a cat in a box.", 'Two.'] }, otro: { p: ['Sí.'], P: ['Yes.'] } };
  for (const [dice, idioma] of [['Hola', 'es'], ['ok', 'es'], ['me gustó mucho la idea del gato', 'es'], ['Hello! Can I get more info on this?', 'en'], ['hi, what is this book', 'en']]) { limpiar(); wa.olvidarCatalogos && wa.olvidarCatalogos(); catalogoA = [LIBRO_S, G]; paginasApp = P; await post(llega(dice)); const m = aMeta(); assert.strictEqual(m.length, 1, dice); const u = m[0].interactive.action.parameters.url; assert.ok(u.includes('libro=el-del-gato') && u.includes('lang=' + idioma) && u.includes('utm_content=quiero'), dice + ': ' + u); }
  limpiar(); catalogoA = [LIBRO_S, G]; paginasApp = P; await post(aviso({ messages: [{ from: '5215522222222', id: 'wamid.FOTO', type: 'sticker', sticker: { id: '9' }, referral: REF }] })); assert.ok(aMeta()[0].interactive.action.parameters.url.includes('libro=el-del-gato'), 'con una carita también');
  const van = aMeta().length; await post(llega('hola?')); assert.strictEqual(aMeta().length, van, 'una vez al día');
  limpiar(); catalogoA = [LIBRO_S, G]; paginasApp = P; await post(llega('ok', { ...REF, body: 'Treinta segundos de un libro.' })); assert.ok(aMeta()[0].interactive.action.parameters.url.includes('libro=' + LIBRO_S._slug), 'si el anuncio no es de un libro, el de la semana');
  limpiar(); catalogoA = [LIBRO_S, G]; await post(llega('ok')); assert.strictEqual(aMeta().length, 1, 'sin el archivo de las páginas, igual se contesta');
  limpiar(); catalogoA = [LIBRO_S]; await post(aviso({ messages: [{ from: '5215522222222', id: 'wamid.NO', type: 'text', text: { body: 'ok' }, referral: { source_type: 'otra cosa' } }] })); assert.strictEqual(aMeta().length, 0, 'lo que no es un anuncio, como siempre');
  for (const x of ['baja', 'cuánto cuesta']) { limpiar(); catalogoA = [LIBRO_S, G]; paginasApp = P; await post(llega(x)); assert.ok(!JSON.stringify(aMeta()).includes('el-del-gato'), x + ': eso tiene su propia respuesta'); }
});
await prueba('C1100, a «¿cuánto cuesta?» se le dicen los tres planes, con los precios y las palabras de triggui.com, y un botón', async () => {
  const { PLANES } = await import('../fuente/textos.mjs'), fuente = fs.readFileSync(new URL('../fuente/textos.mjs', import.meta.url), 'utf8');
  for (const [pide, boton, lleva, dice] of [['¿Cuánto cuesta?', 'Ver los planes', 'https://triggui.com/?utm_source=whatsapp&utm_medium=planes#planes', ['Un libro cada lunes en tu correo', 'Dos libros a la semana en tu correo, lunes y jueves', 'Cada lunes, por WhatsApp, otro libro ya abierto', 'Todo lo de Completo', '28 días gratis', 'sin datos de pago']],
    ['How much is it?', 'See the plans', 'https://triggui.com/en/?utm_source=whatsapp&utm_medium=planes#planes', ['One book every Monday in your email', 'Two books a week in your email, Monday and Thursday', 'Every Monday, on WhatsApp, another book, already open', 'Everything in Complete']]]) {
    limpiar(); await post(texto(pide)); const m = aMeta(); assert.strictEqual(m.length, 1, 'un solo mensaje'); const i = m[0].interactive; assert.strictEqual(i.type, 'cta_url'); assert.ok(i.body.text.length <= 1024 && boton.length <= 20); assert.deepStrictEqual(i.action.parameters, { display_text: boton, url: lleva });
    for (const p of PLANES) assert.ok(i.body.text.includes(p.precio + ' MXN'), 'el precio de ' + p.id); const en = pide === 'How much is it?'; assert.strictEqual((i.body.text.match(/\$/g) || []).length, PLANES.length * (en ? 2 : 1), 'ningún otro precio'); if (en) { for (const p of PLANES) assert.ok(i.body.text.includes(`${p.precio} MXN a ${p.id === 'anual' ? 'year' : 'month'} (about US$${p.usd})`), 'su equivalente: ' + p.id); assert.ok(i.body.text.endsWith('You pay in your own currency.')); }
    for (const d of dice) { assert.ok(i.body.text.toLowerCase().includes(d.toLowerCase()), d); assert.ok(fuente.toLowerCase().includes(d.toLowerCase()), 'así lo dice triggui.com: ' + d); } assert.ok(!/[—–]/.test(i.body.text)); }
  limpiar(); for (let k = 0; k < 5; k++) await post(texto('precio')); assert.strictEqual(aMeta().length, 3, 'hasta tres al día');
  limpiar(); metaNo = (x) => x.type === 'interactive'; await post(texto('precio')); assert.ok(aMeta().pop().text.body.endsWith('#planes'), 'si Meta no acepta el botón, la liga va escrita');
});

await prueba('C849, sin catálogo no contesta (le llega a Badir); Meta repite el aviso: se contesta una vez', async () => {
  catalogoA = [];
  await post(texto('Quiero mi libro'));
  assert.strictEqual(aMeta().length, 0);
  assert.ok(errores.some((e) => e.includes('sin catálogo')));
  limpiar(); catalogoA = [LIBRO_S];
  const c = texto('Quiero mi libro', 'wamid.REPETIDO');
  await post(c); await post(c);
  assert.strictEqual(aMeta().length, 1, 'una sola vez');
});

// ─────────────── las puertas del lunes (C1030) ───────────────
const LIBRO_P = (slug, titulo) => ({ _slug: slug, titulo, autor: 'Autora', frases: ['Frase cero.', 'Frase uno.', 'Frase dos.', 'Frase tres.'], _musica: LIBRO_A._musica, _video: LIBRO_A._video });
const PUERTA = (animo, puerta, regalo, slug, cual = 1) => ['tp1', animo, puerta, regalo, slug, cual].join('|');
const URL_LIBRO = (slug) => 'https://app.triggui.com/t/' + slug + '/?w=s&utm_content=puerta';

await prueba('la puerta: un toque, y su libro ya está abierto: contesta a cómo llegó, con su primera página y un botón, y ahí termina', async () => {
  catalogoPuertas = [LIBRO_P('why-we-sleep', 'Why We Sleep')]; puenteResp = { ok: true, vez: 1, primero: 'why-we-sleep' };
  assert.strictEqual((await post(boton(PUERTA(1, 'clima', 'frase', 'why-we-sleep')))).status, 200);
  const m = aMeta(); assert.strictEqual(m.length, 1, 'un solo mensaje'); const i = m[0].interactive;
  assert.strictEqual(i.type, 'cta_url'); assert.strictEqual(i.header.image.link, HOJA('why-we-sleep', 2)); assert.strictEqual(i.body.text, wa.ecoDe(PUERTAS.puertas.clima, 1) + ' Te abrí un libro.'); assert.strictEqual(i.footer, undefined, 'al que ya le llega los lunes no se le ofrece nada');
  assert.deepStrictEqual(i.action.parameters, { display_text: 'Pasa la página', url: APP_EN('why-we-sleep', 2) }); assert.ok(!/Why We Sleep|Autora/.test(JSON.stringify(m)), 'el título se descubre al final');
  const p = alPuente(); assert.strictEqual(p.length, 1); assert.deepStrictEqual([p[0].tipo, p[0].tel, p[0].wamid, p[0].animo, p[0].puerta, p[0].slug, p[0].cual], ['puerta', '5215511111111', 'wamid.T1', '1', 'clima', 'why-we-sleep', '1']); assert.ok(/^wamid\.IN/.test(p[0].toque));
});

await prueba('la puerta: al segundo toque se le recuerda que ya está abierto, sin decir cuál es; al tercero, nada; un aviso repetido no manda dos', async () => {
  catalogoPuertas = [LIBRO_P('why-we-sleep', 'Why We Sleep'), LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 2, primero: 'why-we-sleep' };
  await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.deepStrictEqual(aMeta().map((m) => m.text.body), ['Uno por lunes: el de hoy ya está abierto, aquí arriba.\n\nEl próximo lunes te abro otro.']);
  for (const [cola, dice] of [['|en', "One per Monday: today's is already open, right above.\n\nNext Monday I'll open another one."], ['|k', 'Uno por lunes: el de hoy ya está abierto, aquí arriba.\n\nEl próximo lunes les abro otro.']]) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 2, primero: 'grit' }; await post(boton(PUERTA(3, 'clima', 'frase', 'grit') + cola)); assert.deepStrictEqual(aMeta().map((m) => m.text.body), [dice]); }
  for (const r of [{ ok: true, vez: 3, primero: 'why-we-sleep' }, { ok: true, repetido: true, vez: 1 }, { ok: true, tope: true }]) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = r; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta().length, 0, JSON.stringify(r)); }
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; const c = boton(PUERTA(3, 'clima', 'frase', 'grit'), 'wamid.MISMO'); await post(c); await post(c); assert.strictEqual(aMeta().length, 1);
});

await prueba('la puerta: si la hoja tarda, si falta puertas.json, si el libro ya no está o si Meta no quiere la imagen, su página sale igual', async () => {
  catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteLento = true; await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); assert.strictEqual(aMeta().length, 1, 'sin la hoja, su libro y ninguna Espiral a medias');
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puertasResp = null; puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta()[0].interactive.body.text, 'Te abrí un libro.');
  limpiar(); puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(3, 'clima', 'frase', 'ya-no-existe'))); assert.strictEqual(aMeta()[0].interactive.header.image.link, HOJA(LIBRO_A._slug, 2), 'el de la semana');
  limpiar(); puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(3, 'clima', 'frase', 'ya-no-existe') + '|k')); assert.strictEqual(aMeta()[0].interactive.header.image.link, HOJA('cuento-de-prueba', 2, '&k=1'), 'en Kids, el cuento de la semana, no el libro de adultos');
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; metaNo = (m) => m.type === 'interactive'; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); const t = aMeta().pop(); assert.strictEqual(t.type, 'text'); assert.ok(t.text.body.endsWith(APP_EN('grit', 2)));
});

await prueba('la Espiral: el cuarto lunes, su camino con sus libros; la invitación solo a quien no paga', async () => {
  const camino = [{ a: '1', p: 'clima', s: 'why-we-sleep' }, { a: '2', p: 'clima', s: 'esencialismo' }, { a: '2', p: 'no-existe', s: 'ya-no-existe' }, { a: '3', p: 'clima', s: 'grit' }], libros = () => [LIBRO_P('why-we-sleep', 'Why We Sleep'), LIBRO_P('esencialismo', 'Esencialismo'), LIBRO_P('grit', 'Grit')];
  catalogoPuertas = libros(); puenteResp = { ok: true, vez: 1, camino, miembro: false, nombre: 'Ana' }; await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); let m = aMeta(); assert.strictEqual(m.length, 3);
  assert.strictEqual(m[1].image.link, 'https://app.triggui.com/lunes/espiral/1223.jpg');
  assert.strictEqual(m[1].image.caption, '🌀 Ana, así llegaste estos cuatro lunes, y esto te encontró:\n\n1. Nublado: *Why We Sleep*\n2. Con mucho viento: *Esencialismo*\n3. un libro\n4. Soleado: *Grit*');
  assert.ok(m[2].interactive.body.text.startsWith('¿Seguimos?')); assert.deepStrictEqual(m[2].interactive.action.parameters, { display_text: '🌀 Sí, sigamos', url: 'https://triggui.com/?utm_source=whatsapp&utm_medium=espiral#planes' });
  limpiar(); catalogoPuertas = libros(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: true, nombre: '' }; await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); m = aMeta(); assert.strictEqual(m.length, 2, 'quien paga no recibe la invitación');
  assert.strictEqual(m[1].image.link, 'https://app.triggui.com/lunes/espiral/23.jpg'); assert.ok(/^🌀 Así llegaste estos dos lunes/.test(m[1].image.caption) && /El próximo hay otra pregunta\.$/.test(m[1].image.caption));
  for (const [r, cual] of [[{ ok: true, vez: 1, camino: camino.slice(3) }, 4], [{ ok: true, vez: 1, camino: [{ a: '9' }, { a: '1' }] }, 4], [{ ok: true, vez: 1, camino }, 3], [{ ok: true, vez: 1 }, 4]]) { limpiar(); catalogoPuertas = libros(); puenteResp = r; await post(boton(PUERTA(3, 'clima', 'frase', 'grit', cual))); assert.strictEqual(aMeta().length, 1, JSON.stringify(r).slice(0, 80)); }
});

// ─────────────── las mismas puertas, en inglés (C1042) ───────────────
const LIBRO_I = (slug, titulo, titulo_en) => ({ ...LIBRO_P(slug, titulo), titulo_en, frases_en: ['Line zero.', 'Line one.', 'Line two.', 'Line three.'], tarjeta_en: { titulo: 'x' } });
const PUERTA_I = (...a) => PUERTA(...a) + '|en', ESP = /[¿¡áéíóúñ]|Tu libro|Hoy el reto|Quiero|Uno por|lunes, y/;

if (PUERTAS.en) await prueba('la Espiral en inglés: sus cuatro lunes, su dibujo y la invitación, a los planes en inglés', async () => {
  const camino = [{ a: '1', p: 'clima', s: 'grit' }, { a: '2', p: 'clima', s: 'esencialismo' }, { a: '2', p: 'no-existe', s: 'ya-no-existe' }, { a: '3', p: 'clima', s: 'grit' }], libros = () => [LIBRO_I('esencialismo', 'Esencialismo', 'Essentialism'), LIBRO_I('grit', 'Grit', 'Grit')];
  limpiar(); catalogoPuertas = libros(); puenteResp = { ok: true, vez: 1, camino, miembro: false, nombre: 'Bob' }; await post(boton(PUERTA_I(3, 'clima', 'frase', 'grit', 4))); let m = aMeta(); assert.strictEqual(m.length, 3);
  assert.deepStrictEqual(m[1].image, { link: 'https://app.triggui.com/lunes/espiral/en/1223.jpg', caption: '🌀 Bob, this is how you showed up these four Mondays, and this is what found you:\n\n1. Cloudy: *Grit*\n2. Very windy: *Essentialism*\n3. a book\n4. Sunny: *Grit*' });
  assert.ok(m[2].interactive.body.text.startsWith('Shall we keep going?')); assert.deepStrictEqual(m[2].interactive.action.parameters, { display_text: '🌀 Yes, keep going', url: 'https://triggui.com/en/?utm_source=whatsapp&utm_medium=espiral#planes' });
  limpiar(); catalogoPuertas = libros(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: true, nombre: '' }; await post(boton(PUERTA_I(3, 'clima', 'frase', 'grit', 4))); m = aMeta(); assert.strictEqual(m.length, 2); assert.ok(/^🌀 This is how you showed up these two Mondays/.test(m[1].image.caption) && /Next Monday, another question\.$/.test(m[1].image.caption));
});

// ─────────────── las mismas puertas, en Kids (C1036: «todo es todo», 26 de diciembre de 2026) ───────────────
const CUENTO = (slug, titulo, titulo_en) => ({ ...LIBRO_I(slug, titulo, titulo_en), autor: 'Cuentista', _video: { candidatos: [] } });
const PUERTA_K = (en, ...a) => PUERTA(...a) + (en ? '|en' : '') + '|k', TUTEO = /\b(te|tu|tus|Toma|Quiero|quieres|llegaste|llegas\?)\b/;

if (PUERTAS.kids) await prueba('la Espiral de Kids: sus cuatro lunes con sus cuentos, su dibujo y la invitación a los planes de Kids; si antes recibía la de adultos, su libro también sale', async () => {
  const camino = [{ a: '1', p: 'clima', s: 'frederick' }, { a: '2', p: 'pila', s: 'esencialismo' }, { a: '2', p: 'no-existe', s: 'ya-no-existe' }, { a: '3', p: 'animal', s: 'el-grufalo' }], K = PUERTAS.puertas, pon = () => { limpiar(); catalogoCuentos = [CUENTO('frederick', 'Frederick', 'Frederick'), CUENTO('el-grufalo', 'El grúfalo', 'The Gruffalo')]; catalogoPuertas = [LIBRO_I('esencialismo', 'Esencialismo', 'Essentialism')]; };
  pon(); puenteResp = { ok: true, vez: 1, camino, miembro: false, nombre: 'Ana' }; await post(boton(PUERTA_K(false, 3, 'animal', 'frase', 'el-grufalo', 4))); let m = aMeta(); assert.strictEqual(m.length, 3);
  assert.deepStrictEqual(m[1].image, { link: 'https://app.triggui.com/lunes/espiral/kids/1223.jpg', caption: `🌀 Ana, así llegaron estos cuatro lunes, y esto los encontró:\n\n1. ${K.clima.kids.toques[0]}: *Frederick*\n2. ${K.pila.kids.toques[1]}: *Esencialismo*\n3. un cuento\n4. ${K.animal.kids.toques[2]}: *El grúfalo*` });
  assert.strictEqual(m[2].interactive.body.text, '¿Seguimos?\n\nCada lunes, una pregunta distinta para hacer en voz alta y un cuento que le queda a cómo llegan.'); assert.deepStrictEqual(m[2].interactive.action.parameters, { display_text: '🌀 Sí, sigamos', url: 'https://triggui.com/kids/?utm_source=whatsapp&utm_medium=espiral#planes' });
  pon(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: false, nombre: '' }; await post(boton(PUERTA_K(true, 3, 'animal', 'frase', 'el-grufalo', 4))); m = aMeta(); assert.strictEqual(m[1].image.link, 'https://app.triggui.com/lunes/espiral/kids/en/23.jpg'); assert.ok(/^🌀 This is how you showed up these two Mondays/.test(m[1].image.caption) && /1\. a story\n2\. [^:]+: \*The Gruffalo\*$/.test(m[1].image.caption), m[1].image.caption); assert.strictEqual(m[2].interactive.action.parameters.url, 'https://triggui.com/en/kids/?utm_source=whatsapp&utm_medium=espiral#planes');
  pon(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: true, nombre: '' }; await post(boton(PUERTA_K(false, 3, 'animal', 'frase', 'el-grufalo', 4))); assert.strictEqual(aMeta().length, 2, 'quien paga no recibe la invitación');
});

// ─────────────── te abrí un libro (C1090, 28 de diciembre de 2026) ───────────────
const A_LAS = (h) => new Date('2026-12-28T' + String(h).padStart(2, '0') + ':30:00-06:00');
await prueba('un lugar del libro cerrado que ya le había llegado: su primera página, con el color de esa parte; dos veces, nada; con el mes en su tope, nada; si la hoja no contesta, sale igual', async () => {
  for (const k of [1, 2, 3, 4]) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|' + k + '|frase|grit')); assert.strictEqual(aMeta().length, 1); const m = aMeta()[0].interactive; assert.strictEqual(m.header.image.link, HOJA('grit', k)); assert.strictEqual(m.body.text, 'Te abrí un libro.'); assert.strictEqual(m.footer, undefined); assert.strictEqual(m.action.parameters.url, APP_EN('grit', k));
    const p = alPuente(); assert.strictEqual(p.length, 1); assert.deepStrictEqual([p[0].tipo, p[0].tel, p[0].wamid, p[0].hoja, p[0].slug], ['hoja', '5215511111111', 'wamid.T2', String(k), 'grit']); assert.ok(/^wamid\.IN/.test(p[0].toque)); }
  for (const [resp, cuantos] of [[{ ok: true, repetido: true, vez: 1 }, 0], [{ ok: true, tope: true }, 0], [{ ok: false, error: 'tipo' }, 1], ['html', 1]]) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = resp; await post(deChat('tp2|2|frase|grit')); assert.strictEqual(aMeta().length, cuantos, JSON.stringify(resp)); }
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteLento = true; await post(deChat('tp2|2|frase|grit')); assert.strictEqual(aMeta().length, 1); limpiar(); puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|2|frase|ya-no-esta')); assert.strictEqual(aMeta().length, 0);
});
if (PUERTAS.kids) await prueba('la página: adultos y Kids, en español y en inglés; por la hora contesta distinto; todo cabe en lo que pide Meta, cada una en su idioma y sin nombrar el libro', async () => {
  const h = PUERTAS.puertas['como-llegas']; assert.deepStrictEqual([8, 15, 22, 3].map((x) => wa.ecoDe(h, 1, A_LAS(x))), [h.ecos[0], h.horas.t[0], h.horas.n[0], h.horas.n[0]]); assert.strictEqual(wa.ecoDe({ ecos: ['a', 'b', 'c'] }, 2), 'b'); assert.strictEqual(wa.ecoDe({}, 2), '');
  const slug = 'un-libro-con-el-nombre-mas-largo-que-hay-en-todo-el-catalogo-de-triggui-hasta-hoy-dia', b = CUENTO(slug, 'T'.repeat(120), 'T'.repeat(120));
  for (const [v, dice, boton] of VERSIONES) for (const k of Object.keys(PUERTAS.puertas)) for (const animo of [1, 2, 3]) for (const regalo of ['frase', 'melodia', 'reto']) for (const x of [8, 15, 22]) {
    const todo = PUERTAS.puertas[k], suya = v.kids ? todo.kids : todo, de = v.en ? suya.en : suya, eco = wa.ecoDe(de, animo, A_LAS(x)), formas = wa.armarPagina({ animo, puerta: k, regalo, ...v }, b, PUERTAS, A_LAS(x)); assert.strictEqual(formas.length, 3); assert.ok(eco);
    for (const f of formas) { const c = f.text ? f.text.body : f.interactive.body.text, u = f.text ? boton : f.interactive.action.parameters.display_text; assert.ok(c.startsWith(eco + ' ' + dice) && c.length < 1024 && u === boton && !/T{5}/.test(JSON.stringify(f))); if (v.en) assert.ok(!ESP.test(c), c); }
  }
});
await prueba('los botones del libro cerrado: una carga que no es nuestra no hace nada', async () => {
  for (const c of ['tp2|0|frase|grit', 'tp2|5|frase|grit', 'tp2|1|otro|grit', 'tp2|1|frase|../x', 'tp2|1|frase|Grit', 'tp2|1|frase|grit|fr', 'tp2|1|frase|grit|k|en', 'tp2|1|frase', 'xtp2|1|frase|grit']) assert.strictEqual(wa.leerLugar(c), null, c);
});

await prueba('las puertas: una carga que no es nuestra no hace nada', async () => {
  for (const c of ['tp1|4|clima|frase|grit|1', 'tp1|1|../x|frase|grit|1', 'tp1|1|clima|otro|grit|1', 'tp1|1|clima|frase|Grit|1', 'tp1|1|clima|frase|grit|5', 'tp1|1|clima|frase|grit', 'tp2|1|clima|frase|grit|1', 'tp1|1|clima|frase|grit|1|fr', 'tp1|1|clima|frase|grit|1|en|1', 'tp1|1|clima|frase|grit|1|k|en', 'tp1|1|clima|frase|grit|1|kids', 'tp1|1|clima|frase|grit|1|k|k']) { limpiar(); await post(boton(c)); assert.strictEqual(llamadas.length, 0, c); }
});

await prueba('el tope: «Quiero mi libro» se contesta tres veces al día por persona, y nada cuando el mes llegó a 900', async () => {
  for (let i = 0; i < 5; i++) await post(texto('Quiero mi libro')); assert.strictEqual(aMeta().length, 3, 'tres respuestas');
  await post(texto('Quiero mi libro', undefined, '5215522222222')); assert.strictEqual(aMeta().length, 4, 'otra persona, sí');
  limpiar(); puenteResp = { ok: true, tope: true }; await post(texto('Quiero mi libro')); assert.strictEqual(aMeta().length, 1); await post(texto('Quiero mi libro', undefined, '5215533333333')); assert.strictEqual(aMeta().length, 1, 'desde el tope, nada');
  await post(texto('BAJA')); assert.strictEqual(aMeta().length, 2, 'la baja se atiende siempre');
});

const APP_DIR = process.env.TRIGGUI_APP || path.join(AQUI, '..', '..', 'triggui-app');   // las dos carpetas, una junto a la otra
const AS = path.join(APP_DIR, 'apps-script', 'Triggui WhatsApp.js');
const PU = path.join(APP_DIR, 'apps-script', 'Triggui Puertas.js');   // C1030
const AP = PU.replace('Triggui Puertas', 'Triggui Apuntados');   // 30 de diciembre de 2026
if (fs.existsSync(AS)) {
  await prueba('mismo criterio que el Apps Script: melodías, videos, inglés y la carga de cada botón', async () => {
    const ctx = vm.createContext({});
    vm.runInContext(fs.readFileSync(AS, 'utf8'), ctx);
    const raro = { _slug: 'raro', titulo: 'R', frases: ['a'], frases_en: ['b'], tarjeta_en: {}, _edicion_numero: 7,
      _musica: { candidatos: [null, { cancion: 'a', preview: 'p' }, { cancion: 'b' }, { cancion: 'c', preview: 'p' }, { cancion: 'd', preview: 'p' }, { cancion: 'e', preview: 'p' }] },
      _video: { candidatos: [{ id: '' }, { id: 'x' }, { id: 'y' }, null, { id: 'z' }, { id: 'w' }] } };
    for (const b of [raro, LIBRO_A, LIBRO_K]) {
      assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waMusica_(b))), wa.musica(b));
      assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waVideos_(b))), wa.videos(b));
      assert.strictEqual(ctx.waTieneEn_(b), wa.tieneEn(b));
    }
    const cfg = { idioma: { es: 'es_MX', en: 'en_US' } };
    for (const de of ['tarjeta', 'melodia', 'video', 'libro']) assert.ok(vm.runInContext('WA_ACCIONES.concat("libro")', ctx).includes(de), 'el puente anota «' + de + '»');
    for (const [persona, libro] of [[{ tel: '525511111111', clave: '525511111111', lang: 'es', cat: 'adultos' }, LIBRO_A],
      [{ tel: '15125550101', clave: '15125550101', lang: 'en', cat: 'adultos' }, LIBRO_A],
      [{ tel: '525522222222', clave: '525522222222', lang: 'es', cat: 'kids' }, LIBRO_K]]) {
      const c = ctx.waPayload_(persona, libro, cfg);
      for (const b of c.template.components.slice(2)) {
        const p = wa.leerCarga(b.parameters[0].payload);
        assert.ok(p, 'la carga del Apps Script la lee /api/wa: ' + b.parameters[0].payload);
        assert.strictEqual(p.slug, libro._slug);
      }
    }
  });
  // C477: el perfil y sus funciones viven en el cartero; se toma su bloque real, como en las pruebas del Apps Script.
  const CARTERO = path.join(APP_DIR, 'apps-script', 'Triggui Correos Semanales.js');
  const BLOQUE_PERFIL = fs.existsSync(CARTERO) ? (fs.readFileSync(CARTERO, 'utf8').match(/\/\* 👧 C477: el perfil de cada persona[\s\S]*?\nfunction colPerfil_\(sheet, crear\) \{[\s\S]*?\n\}\n/) || [''])[0] : '';
  await prueba('mismo contrato que el Apps Script: lo que /api/wa le manda al puente, waPuente_ lo acepta', async () => {
    // Las llamadas reales de /api/wa (C485 y las de antes), pasadas tal cual al waPuente_ del Apps Script con dobles de Google.
    await post(boton('tg1|tarjeta|a|libro-de-prueba|es|0|0'));
    await post(texto('BAJA'));
    await post(aviso({ statuses: [{ id: 'wamid.T1', status: 'delivered', recipient_id: '5215511111111' }] }));
    await post(preferencia('stop', '5215511111111', '10'));
    await post(preferencia('resume', '5215511111111', '11'));
    await post(plantilla({ event: 'PAUSED', other_info: { title: 'FIRST_PAUSE', description: 'Paused for 3 hours.' } }));
    const enviados = alPuente();
    assert.deepStrictEqual(enviados.map((p) => p.tipo), ['boton', 'baja', 'estado', 'preferencia', 'preferencia', 'plantilla']);
    // Los botones del 22 de diciembre: AJUSTES, la pausa, volver y «Quiero el libro», en el orden en que alguien los tocaría.
    limpiar(); puenteResp = { ok: true, filas: 1, estado: 'lunes' };
    await post(texto('AJUSTES')); await post(deChat('tga|pausa|es')); await post(deChat('tga|volver|es')); await post(deChat('tga|baja|es')); await post(deChat('tga|volver|es'));
    await post(deChat('tg2|libro|a|libro-de-prueba|es|0|0|tmv|l'));
    const deBotones = alPuente();
    assert.deepStrictEqual(deBotones.map((p) => p.tipo), ['ajustes', 'pausa', 'volver', 'baja', 'volver', 'boton']);
    const hoja = (filas) => ({ filas, getDataRange: () => ({ getValues: () => filas.map((f) => f.slice()) }),
      getRange: (r, c) => ({ setValue: (v) => { filas[r - 1][c - 1] = v; }, getValue: () => filas[r - 1][c - 1] }),
      appendRow: (f) => filas.push(f.slice()), setFrozenRows: () => {} });
    const enc = new Array(17).fill(''); enc[16] = 'WhatsApp';
    const persona = new Array(17).fill(''); persona[3] = '5215511111111'; persona[16] = 'sí';
    const hojas = { Principal: hoja([enc, persona]) };
    const correos = [], props = {};
    const cache = {};
    const ctx = vm.createContext({
      SHEET_NAME: 'Principal', UNSUBSCRIBE_COL: 15, sanitizarNombre: (x) => x,
      PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === 'WA_PUENTE_CLAVE' ? ENV.WA_PUENTE_CLAVE : props[k] || null), setProperty: (k, v) => { props[k] = v; } }) },
      LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
      SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => hojas[n] || null,
        insertSheet: (n) => (hojas[n] = hoja([])) }) },
      Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'UTC' },
      CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
      MailApp: { sendEmail: (to, asunto, texto) => correos.push({ asunto, texto }) }, Logger: { log: () => {} }, DIAG_EMAIL: 'diag@ejemplo.com'
    });
    vm.runInContext(BLOQUE_PERFIL, ctx);
    Object.assign(ctx, { UNSUBSCRIBE_COL: 15, isRowUnsubscribed: () => false, debeMarcarseExpired: () => false, leerIdiomaFila: () => 'es' });
    vm.runInContext(fs.readFileSync(AS, 'utf8'), ctx);
    if (fs.existsSync(PU)) vm.runInContext(fs.readFileSync(PU, 'utf8'), ctx);
    const pasos = deBotones.map((p) => { const r = JSON.parse(JSON.stringify(ctx.waPuente_(p))); return [p.tipo, r.ok, r.estado || '', hojas.Principal.filas[1][16].split(' ')[0]]; });
    assert.deepStrictEqual(pasos, [['ajustes', true, 'lunes', 'sí'], ['pausa', true, 'pausa', 'pausa'], ['volver', true, 'lunes', 'sí'], ['baja', true, 'baja', 'baja'], ['volver', true, 'lunes', 'sí'], ['boton', true, '', 'sí']]);
    assert.strictEqual(hojas.Principal.filas[1][16], 'sí', 'después de la pausa, la baja y «fue sin querer», quedó como estaba');
    hojas['WA eventos'].filas.length = 1;
    const res = enviados.map((p) => JSON.parse(JSON.stringify(ctx.waPuente_(p))));
    assert.ok(res.every((r) => r.ok === true && !r.repetido), JSON.stringify(res));
    const plantillaOtraVez = JSON.parse(JSON.stringify(ctx.waPuente_(enviados[5])));
    assert.deepStrictEqual(plantillaOtraVez, { ok: true, repetido: true }, 'Meta repite el aviso en otra instancia: el Apps Script no manda otro correo');
    assert.ok(/^baja \d{4}-\d{2}-\d{2} \(dejó de recibir marketing\) · antes: sí$/.test(hojas.Principal.filas[1][16]), hojas.Principal.filas[1][16]);
    assert.deepStrictEqual(hojas['WA eventos'].filas.slice(1).map((f) => [f[1], f[4]]),
      [['boton', 'tarjeta'], ['baja', 'BAJA'], ['estado', 'delivered'], ['preferencia', 'stop'], ['preferencia', 'resume'], ['plantilla', 'PAUSED']]);
    assert.strictEqual(correos.length, 1);
    assert.strictEqual(correos[0].asunto, 'Triggui WhatsApp: la plantilla triggui_lunes (es_MX), pausada por Meta');
    if (!fs.existsSync(PU)) return;
    // C1030: el toque de la puerta y la cuenta del mes, también tal cual los manda el robot.
    limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 };
    await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); await post(texto('Quiero mi libro')); const [toque, cuenta] = alPuente();
    const r1 = JSON.parse(JSON.stringify(ctx.waPuente_(toque))); assert.deepStrictEqual(r1, { ok: true, vez: 1, primero: 'grit', camino: [{ a: '3', p: 'clima', s: 'grit' }], miembro: false, nombre: '' });
    assert.strictEqual(ctx.waPuente_(toque).repetido, true); assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(cuenta))), { ok: true, tope: false });
    assert.ok(/\|\d+$/.test(props.WA_CUENTA_DEL_MES)); assert.ok(!JSON.stringify(props).includes('5511111111'), 'la cuenta no dice de quién');
    // C1059: y el lugar donde quiso abrir su libro.
    if (/function puHoja_/.test(fs.readFileSync(PU, 'utf8'))) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|4|frase|grit')); const [lugar] = alPuente(); assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(lugar))), { ok: true, vez: 1 }); assert.strictEqual(ctx.waPuente_(lugar).repetido, true); }
  });
  if (BLOQUE_PERFIL) {
    await prueba('C477, mismo contrato: el cambio de perfil que manda /api/wa lo acepta waPuente_, y lo que regresa arma la confirmación', async () => {
      limpiar();
      await post(texto('kids', 'wamid.PC1'));
      const enviado = alPuente()[0];
      assert.deepStrictEqual([enviado.tipo, enviado.perfil, enviado.wamid], ['perfil', 'kids', 'wamid.PC1']);
      const filas = [['Nombre', 'Apellido', 'Email', 'Teléfono', 'IDIOMA'], ['Ana', '', 'a@x.com', "'+5215511111111", 'es']];
      const hoja = { filas, getDataRange: () => ({ getValues: () => filas.map((f) => f.slice()) }),
        getLastColumn: () => Math.max(...filas.map((f) => f.length)),
        getRange: (r, c, nr, nc) => ({ setValue: (v) => { filas[r - 1][c - 1] = v; }, getValue: () => filas[r - 1][c - 1],
          getValues: () => filas.slice(r - 1, r - 1 + (nr || 1)).map((f) => Array.from({ length: nc || 1 }, (_, j) => (f[c - 1 + j] === undefined ? '' : f[c - 1 + j]))) }),
        appendRow: (f) => filas.push(f.slice()), setFrozenRows: () => {} };
      const hojas = { Principal: hoja };
      const cache = {};
      const respJson = (o) => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(o) });
      const ctx = vm.createContext({
        SHEET_NAME: 'Principal', CONTENIDO_URL: 'https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_manual.json',
        PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ WA_PUENTE_CLAVE: ENV.WA_PUENTE_CLAVE, PERFIL_ACTIVO: 'si' })[k] || null }) },
        SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => hojas[n] || null, insertSheet: (n) => (hojas[n] = Object.assign({}, hoja, { filas: [] })) }) },
        leerIdiomaFila: (sh, r) => (String(filas[r - 1][4] || '') === 'en' ? 'en' : 'es'),
        UrlFetchApp: { fetch: (url) => respJson({ libros: [url.endsWith('contenido_kids.json') ? LIBRO_K : LIBRO_A] }) },
        Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'UTC' },
        CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
        MailApp: { sendEmail: () => {} }, Logger: { log: () => {} }, DIAG_EMAIL: 'diag@ejemplo.com'
      });
      vm.runInContext(BLOQUE_PERFIL, ctx);
      vm.runInContext(fs.readFileSync(AS, 'utf8'), ctx);
      const r = JSON.parse(JSON.stringify(ctx.waPuente_(enviado)));
      assert.deepStrictEqual(r, { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: 'Cuento', liga: LIGA_K });
      assert.strictEqual(filas[1][filas[0].indexOf('PERFIL')], 'kids');
      assert.deepStrictEqual([wa.textoPerfil(r).split('\n')[0], wa.mensajePerfil(r)[0].interactive.action.parameters.url], ['Listo, ya están en Triggui Kids. Te abrí un cuento.', PAGINA_K], 'de la liga que regresa el Apps Script sale el cuento que /api/wa abre en la confirmación');
      assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(enviado))), Object.assign({}, r, { repetido: true }), 'Meta repite: la misma respuesta, sin volver a escribir');
    });
  }
} else {
  console.log('  · (sin la comparación con el Apps Script: no encontré ' + AS + ')');
}

if (fs.existsSync(PU) && fs.existsSync(AS)) {
  await prueba('te abrí un libro: el robot, el lunes y el correo dicen lo mismo, con la misma imagen, y caen en la misma página de la app; en las cuatro versiones', async () => {
    const ctx = vm.createContext({ Utilities: {}, waProp_: () => '', waSinAcentos_: (x) => x, WA_HOJA_ENVIOS: '', TRIGGUI_STYLE_CONFIG: { sans: 'x', cardWidth: 520 }, cajaTonos_: () => ({}), cajaDeTriggui_: (t, x, d) => '<div>' + t + '</div>' + d, _esc: (x) => String(x).replace(/&/g, '&amp;'), Logger: { log() {} },
      UrlFetchApp: { fetch: (u) => ({ getResponseCode: () => 200, getContentText: () => fs.readFileSync(path.join(path.dirname(RUTA_PUERTAS), u.replace('https://app.triggui.com/', '')), 'utf8') }) } }); vm.runInContext(fs.readFileSync(PU, 'utf8') + ';this.PA_DICE = PA_DICE;', ctx); vm.runInContext(fs.readFileSync(AP, 'utf8') + ';this.AP_BOTONES = AP_BOTONES;', ctx);
    for (const [v, dice, boton] of VERSIONES) { const slug = v.kids ? 'matilda' : 'grit', [m] = wa.armarPagina({ regalo: 'frase', ...v }, { _slug: slug }), i = m.interactive, d = ctx.paDef_('pagina', v.kids ? 'kids' : 'adultos', v.en ? 'en' : 'es'); assert.deepStrictEqual([d.cuerpo, d.toque], [dice, boton]);
      const c = ctx.paCuerpo_(d, '525511111111', slug, { idioma: { es: 'es_MX', en: 'en_US' } }, '', ''), t = c.template.components; assert.strictEqual(t[0].parameters[0].image.link, i.header.image.link); assert.strictEqual('https://app.triggui.com/' + t[1].parameters[0].text, i.action.parameters.url);
      const e = ctx.paAbre_({ _slug: slug }, v.kids, v.en), q = (u) => ['libro', 'hoja', 'lang'].map((k) => new URL(u).searchParams.get(k)).join(); assert.ok(e.html.includes(i.header.image.link.replace(/&/g, '&amp;')) && e.html.includes('>' + dice + '<') && e.html.includes('>' + boton + '<')); const u = /href="([^"]+)"/.exec(e.html)[1].replace(/&amp;/g, '&'); assert.strictEqual(q(u), q(i.action.parameters.url)); assert.strictEqual(new URL(u).searchParams.get('de'), 'correo'); assert.ok(e.plano.includes(u)); assert.strictEqual(e.vista, dice + ' ' + boton + '.'); assert.ok(e.asunto.length > 10 && !/\*/.test(e.asunto)); }
    assert.strictEqual(ctx.paAbre_({ _slug: 'no-existe' }, false, false).html, '');
  });
  await prueba('las puertas: el robot entiende cada carga que arma el Apps Script', async () => {
    const ctx = vm.createContext({ Utilities: { formatDate: () => '9' }, Session: { getScriptTimeZone: () => 'UTC' }, sanitizarNombre: (x) => x });
    vm.runInContext(fs.readFileSync(AS, 'utf8'), ctx); vm.runInContext(fs.readFileSync(PU, 'utf8'), ctx);
    const cat = {}; for (const a of [1, 2, 3]) for (const [x] of [...PUERTAS.libros[a], ...PUERTAS.reserva[a]]) cat[x] = true;
    const cuentos = {}; if (PUERTAS.kids) for (const a of [1, 2, 3]) for (const [x] of [...PUERTAS.kids.libros[a], ...PUERTAS.kids.reserva[a]]) cuentos[x] = true;
    for (const puerta of Object.keys(PUERTAS.puertas)) for (const regalo of PUERTAS.regalos) for (const cual of [1, 4]) {
      const m = ctx.puMensaje_({ tel: '525511111111', clave: '525511111111', nombre: 'Ana' }, { puerta, regalo }, '2027-01-04', cual, PUERTAS, {}, cat, [], { idioma: { es: 'es_MX' } });
      m.cuerpo.template.components.filter((c) => c.type === 'button').forEach((c, i) => { const p = wa.leerPuerta(c.parameters[0].payload); assert.deepStrictEqual([p.animo, p.puerta, p.regalo, p.cual, p.en], [i + 1, puerta, regalo, cual, false]); assert.ok(cat[p.slug]); });
      if (!PUERTAS.en) continue;   // y en inglés: su idioma, sus libros
      const w = ctx.puMensaje_({ tel: '15125550101', clave: '15125550101', nombre: 'Bob', lang: 'en' }, { puerta, regalo }, '2027-01-04', cual, ctx.puVista_(PUERTAS, 'en'), {}, cat, [], { idioma: { es: 'es_MX', en: 'en_US' } }); assert.strictEqual(w.cuerpo.template.language.code, 'en_US');
      w.cuerpo.template.components.filter((c) => c.type === 'button').forEach((c, i) => { const p = wa.leerPuerta(c.parameters[0].payload); assert.deepStrictEqual([p.animo, p.puerta, p.regalo, p.cual, p.en], [i + 1, puerta, regalo, cual, true]); assert.ok([...PUERTAS.en.libros[i + 1], ...PUERTAS.en.reserva[i + 1]].some((x) => x[0] === p.slug)); });
      if (PUERTAS.kids) for (const lang of ['es', 'en']) { const q = ctx.puMensaje_({ tel: '15125550101', clave: '15125550101', nombre: 'Eva', lang, cat: 'kids' }, { puerta, regalo }, '2027-01-04', cual, ctx.puVista_(PUERTAS, lang, true), {}, cuentos, [], { idioma: { es: 'es_MX', en: 'en_US' } }), listas = lang === 'en' ? PUERTAS.kids.en : PUERTAS.kids; assert.strictEqual(q.nombre, 'triggui_puerta_kids_' + puerta.replace(/-/g, '_'));
        q.cuerpo.template.components.filter((c) => c.type === 'button').forEach((c, i) => { const p = wa.leerPuerta(c.parameters[0].payload); assert.deepStrictEqual([p.animo, p.puerta, p.regalo, p.cual, p.en, p.kids], [i + 1, puerta, regalo, cual, lang === 'en', true]); assert.ok([...listas.libros[i + 1], ...listas.reserva[i + 1]].some((x) => x[0] === p.slug)); }); }
    }
  });
} else console.log('  · (sin la comparación de las puertas: no encontré ' + PU + ')');

/* ─────────────── apuntarse con un toque (30 de diciembre de 2026) ─────────────── */

const HOJA_DICE = (dice) => (p) => (dice[p.tipo] === undefined ? { ok: true } : typeof dice[p.tipo] === 'function' ? dice[p.tipo](p) : dice[p.tipo]);
const conNombre = (m, nombre) => aviso({ contacts: [{ wa_id: m.from, profile: { name: nombre } }], messages: [m] });
const toca = (payload, o = {}) => conNombre({ from: '5215511111111', id: 'wamid.SI' + (++folio), type: 'button', context: { id: 'wamid.T1' }, button: { payload, text: 'x' }, ...o }, 'Zoé 🌻');
const deTipo = (tipo) => alPuente().filter((p) => p.tipo === tipo);
const HASTA = { ok: true, hasta: '2027-02-01', ya: false, nuevo: false, perfil: 'adultos', lang: 'es' };
const PREGUNTAS = [[{}, 'Quiero mi libro', '¿Quieres un libro cada lunes, aquí mismo? Los primeros 28 días son gratis.', 'tgs|si|a|es|c', 'Sí, cada lunes', '📖 Otro libro'], [{ en: true }, 'I want my book', 'Would you like a book every Monday, right here? The first 28 days are free.', 'tgs|si|a|en|c', 'Yes, every Monday', '📖 Another book'],
  [{ kids: true }, 'Queremos un cuento', '¿Quieren un cuento cada lunes, aquí mismo? Los primeros 28 días son gratis.', 'tgs|si|k|es|c', 'Sí, cada lunes', '📖 Otro cuento'], [{ en: true, kids: true }, 'We want a story', 'Would you like a story every Monday, right here? The first 28 days are free.', 'tgs|si|k|en|c', 'Yes, every Monday', '📖 Another story']];

await prueba('Estados Unidos: Meta no entrega ahí el lunes, así que se le ofrece por correo, con su botón al formulario; y los planes no prometen lo que no llega', async () => {
  const { esEEUU, MAS_UNO_SIN_EEUU } = await import('../api/_eeuu.js'), DE_ALLA = '15125550101'; assert.deepStrictEqual(['+1 (512) 555-0101', '13055551234', '14165550101', '18095550101', '17875550101', '5215512345678', '5512345678', '', null].map(esEEUU), [true, true, false, false, false, false, false, false, false]); assert.strictEqual(new Set(MAS_UNO_SIN_EEUU).size, MAS_UNO_SIN_EEUU.length);
  for (const [pide, dice, boton, url] of [['Quiero mi libro', '¿Quieres un libro cada lunes? En Estados Unidos te llega por correo. Los primeros 28 días son gratis.', 'Que me llegue', 'https://triggui.com/'], ['I want my book', 'Would you like a book every Monday? In the US it comes by email. The first 28 days are free.', 'Send it to me', 'https://triggui.com/en/'],
    ['Queremos un cuento', '¿Quieren un cuento cada lunes? En Estados Unidos les llega por correo. Los primeros 28 días son gratis.', 'Que nos llegue', 'https://triggui.com/kids/'], ['We want a story', 'Would you like a story every Monday? In the US it comes by email. The first 28 days are free.', 'Send it to us', 'https://triggui.com/en/kids/']]) {
    limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: true } }); await post(texto(pide, 'wamid.US' + (++folio), DE_ALLA)); const m = aMeta(), i = m[1].interactive; assert.strictEqual(m.length, 2, pide); assert.deepStrictEqual([i.type, i.body.text, i.action.parameters.display_text, i.action.parameters.url], ['cta_url', dice, boton, url + '?utm_source=whatsapp&utm_medium=correo#form']); assert.ok(!/tgs\|/.test(JSON.stringify(m[1])), 'sin «Sí, cada lunes»');
  }
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'eeuu', lang: 'en' } }); await post(toca('tgs|si|a|en|c', { from: DE_ALLA })); assert.strictEqual(aMeta().at(-1).interactive.action.parameters.url, 'https://triggui.com/en/?utm_source=whatsapp&utm_medium=correo#form', 'si toca un «Sí» de antes, tampoco se queda sin respuesta');
  for (const [pide, falta] of [['precio', /por WhatsApp/], ['how much is it', /on WhatsApp/]]) { limpiar(); await post(texto(pide, 'wamid.P' + (++folio), DE_ALLA)); assert.ok(!falta.test(aMeta().at(-1).interactive.body.text), pide); limpiar(); await post(texto(pide, 'wamid.P' + (++folio), '5215577777777')); assert.ok(falta.test(aMeta().at(-1).interactive.body.text), pide + ', en México sí'); }
  if (fs.existsSync(AS)) { const W = fs.readFileSync(AS, 'utf8'); assert.strictEqual(/WA_MAS_UNO_SIN_EEUU = "([^"]+)"/.exec(W)[1], MAS_UNO_SIN_EEUU.join(' '), 'la lista del Apps Script'); } assert.ok(fs.readFileSync(new URL('../sitio.js', import.meta.url), 'utf8').includes(MAS_UNO_SIN_EEUU.join(' ')), 'la lista del formulario');
});

await prueba('apuntarse: medio minuto después de abrirle su libro se le pregunta si quiere uno cada lunes, con «Otro libro» a un lado; en los dos idiomas y en Kids', async () => {
  for (const [, pide, dice, carga, si, otro] of PREGUNTAS) {
    limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A, mas('otro-mas')]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: true } }); await post(texto(pide)); const m = aMeta(); assert.strictEqual(m.length, 2, pide); assert.strictEqual(loDemas().length, 0, 'en lugar de lo que también trae, no además');
    assert.strictEqual(m[1].interactive.body.text, dice); const b = botonesDe(m[1]); assert.deepStrictEqual(b[0], [carga, si]); assert.strictEqual(b[1][1], otro); assert.ok(/^tg2\|tarjeta\|[ak]\|[a-z0-9-]+\|(es|en)\|0\|0\|\|q$/.test(b[1][0])); assert.strictEqual(b.length, 2); assert.ok(b.every((x) => [...x[1]].length <= 20)); assert.strictEqual(deTipo('cuenta').length, 2);
  }
  for (const r of [{ ok: true, preguntar: false }, { ok: false, error: 'tel' }, 'html']) { limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ ofrece: r }); await post(texto('Quiero mi libro')); assert.strictEqual(aMeta().length, 1); assert.strictEqual(loDemas().length, 1, 'si no le toca, o la hoja no contesta, lo que también trae su libro'); }
  limpiar(); catalogoA = [LIBRO_S]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: true } }); await post(texto('Quiero mi libro')); assert.deepStrictEqual(botonesDe(aMeta()[1]).map((x) => x[0]), ['tgs|si|a|es|c'], 'sin la lista de los lunes, la pregunta sola');
});
await prueba('apuntarse: con «Sí, cada lunes» queda en la hoja con su nombre y se le dice hasta cuándo es gratis; en los dos idiomas y en Kids; una sola vez', async () => {
  for (const [carga, datos, dice, puso] of [['tgs|si|a|es|l', HASTA, 'Listo. Cada lunes te abro un libro aquí. Es gratis hasta el 1 de febrero, sin datos de pago.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.', ['adultos', 'es', 'l']], ['tgs|si|a|en|c', { ...HASTA, lang: 'en' }, 'Done. Every Monday I open a book for you here. Free until February 1, no payment details.\n\nTo change something or stop, write SETTINGS.', ['adultos', 'en', 'c']],
    ['tgs|si|k|es|a', { ...HASTA, perfil: 'kids' }, 'Listo. Cada lunes les abro un cuento aquí. Es gratis hasta el 1 de febrero, sin datos de pago.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.', ['kids', 'es', 'a']], ['tgs|si|k|en|l', { ...HASTA, perfil: 'kids' }, 'Done. Every Monday I open a story for you here. Free until February 1, no payment details.\n\nTo change something or stop, write SETTINGS.', ['kids', 'en', 'l']],
    ['tgs|si|a|es|l', { ok: true, hasta: '', ya: true, perfil: 'adultos' }, 'Listo. Cada lunes te abro un libro aquí.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.', ['adultos', 'es', 'l']]]) {
    limpiar(); puenteResp = HOJA_DICE({ apunta: datos }); const m = toca(carga, { id: 'wamid.UNA' + (++folio) }); await post(m); await post(m); assert.deepStrictEqual(aMeta().map((x) => x.text.body), [dice]); const p = deTipo('apunta'); assert.strictEqual(p.length, 1, 'el mismo aviso, una vez'); assert.deepStrictEqual([p[0].tel, p[0].nombre, p[0].perfil, p[0].lang, p[0].de], ['5215511111111', 'Zoé 🌻', ...puso]); assert.ok(/^wamid\.UNA/.test(p[0].wamid)); assert.strictEqual(deTipo('cuenta').length, 1);
  }
  limpiar(); puenteResp = HOJA_DICE({ apunta: HASTA }); await post(aviso({ messages: [{ from: '5215511111111', id: 'wamid.CH', type: 'interactive', context: { id: 'x' }, interactive: { type: 'button_reply', button_reply: { id: 'tgs|si|a|es|c', title: 'x' } } }] })); assert.ok(/^Listo\./.test(aMeta()[0].text.body), 'también con el botón del chat, y sin nombre'); assert.strictEqual(deTipo('apunta')[0].nombre, '');
  for (const mala of ['tgs|si|a|es', 'tgs|quiza|a|es|l', 'tgs|si|z|es|l', 'tgs|si|a|fr|l', 'tgs|si|a|es|x', 'tgs|si|a|es|l|1']) { assert.strictEqual(wa.leerSi(mala), null); limpiar(); await post(toca(mala)); assert.strictEqual(llamadas.length, 0, mala); }
});
await prueba('apuntarse: si la hoja falla no se confirma y Meta repite el aviso; a quien ya tuvo sus 28 días se le dice el plan, con el precio de triggui.com', async () => {
  for (const falla of [{ result: 'lock_timeout' }, 'html']) { limpiar(); puenteResp = HOJA_DICE({ apunta: falla }); assert.strictEqual((await post(toca('tgs|si|a|es|l'))).status, 500); assert.strictEqual(aMeta().length, 0); }
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'tel' } }); assert.strictEqual((await post(toca('tgs|si|a|es|l'))).status, 200); assert.strictEqual(aMeta().length, 0); assert.ok(/no pudo anotar/.test(errores.join()));
  const { PLANES } = await import('../fuente/textos.mjs'), completo = PLANES.find((p) => p.id === 'completo').precio + ' MXN';
  for (const [carga, dice, boton, url] of [['tgs|si|a|es|c', 'Tus 28 días gratis ya pasaron. Con el plan Completo te sigue llegando un libro aquí cada lunes, y dos a la semana en tu correo: ' + completo + ' al mes.', 'Quiero seguir', 'https://triggui.com/seguir'], ['tgs|si|k|es|c', 'Tus 28 días gratis ya pasaron. Con el plan Completo les sigue llegando un cuento aquí cada lunes, y dos a la semana en tu correo: ' + completo + ' al mes.', 'Queremos seguir', 'https://triggui.com/kids/seguir'],
    ['tgs|si|a|en|c', 'Your 28 free days are over. With the Complete plan you keep getting a book here every Monday, and two a week in your email: ' + completo + ' a month (about US$8).', 'Keep them coming', 'https://triggui.com/en/seguir'], ['tgs|si|k|en|c', 'Your 28 free days are over. With the Complete plan you keep getting a story here every Monday, and two a week in your email: ' + completo + ' a month (about US$8).', 'Keep them coming', 'https://triggui.com/en/kids/seguir']]) {
    limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'ya_tuvo', lang: 'es' } }); await post(toca(carga)); const i = aMeta()[0].interactive; assert.deepStrictEqual([aMeta().length, i.type, i.body.text, i.action.parameters.display_text], [1, 'cta_url', dice, boton]); assert.strictEqual(i.action.parameters.url, url); assert.ok([...boton].length <= 20, boton); }
});
await prueba('apuntarse: «No, gracias» lo da de baja en ese momento, se anota que fue eso y se puede deshacer; AJUSTES dice hasta cuándo es gratis y, si ya terminó, el plan', async () => {
  for (const [carga, dice] of [['tgs|no|a|es|l', 'Listo: por WhatsApp ya no te llega nada más. Gracias por leer con Triggui 💛'], ['tgs|no|k|en|l', 'Done: nothing else will reach you on WhatsApp. Thanks for reading with Triggui 💛']]) { limpiar(); await post(toca(carga)); assert.deepStrictEqual([alPuente()[0].tipo, alPuente()[0].motivo, aMeta()[0].interactive.body.text, botonesDe(aMeta()[0])[0][0].split('|')[1]], ['baja', 'No, gracias', dice, 'volver']); }
  limpiar(); await post(texto('BAJA')); assert.strictEqual(alPuente()[0].motivo, 'BAJA');
  const con = (d) => wa.mensajeAjustes({ estado: 'lunes', perfil: 'adultos', lang: 'es', hasta: '2027-02-01', ...d }); assert.strictEqual(con({}).interactive.body.text, 'Cada semana te llega aquí un libro, gratis hasta el 1 de febrero. ¿Qué quieres cambiar?'); assert.strictEqual(con({ lang: 'en', perfil: 'kids' }).interactive.body.text, 'Every week a book reaches you here to read with your kids, free until February 1. What would you like to change?'); assert.strictEqual(con({ hasta: '' }).interactive.body.text, 'Cada semana te llega aquí un libro. ¿Qué quieres cambiar?');
  assert.ok(/^Tus 28 días gratis ya pasaron\./.test(con({ estado: 'nada', hasta: '', tuvo: true }).interactive.body.text)); assert.ok(/no te llega nada/.test(con({ estado: 'nada', hasta: '' }).text.body));
});
await prueba('apuntarse: contestar escribiendo «sí» o «no» vale igual que el botón, si se le preguntó; si no, le llega a Badir; «ok» no es un sí', async () => {
  for (const f of ['Sí', 'si', 'SÍ!', 'Síii', 'Sí, cada lunes', 'sí quiero', 'Sí por favor 🙌', 'claro que sí', 'Quiero uno cada lunes']) assert.deepStrictEqual(wa.diceSiONo(f), { valor: 'si', lang: 'es' }, f); for (const f of ['Yes', 'yes please!', 'Yes, every Monday', 'sure']) assert.deepStrictEqual(wa.diceSiONo(f), { valor: 'si', lang: 'en' }, f); for (const [f, l] of [['No', 'es'], ['No, gracias', 'es'], ['por ahora no', 'es'], ['No, thanks', 'en'], ['nope', 'en']]) assert.deepStrictEqual(wa.diceSiONo(f), { valor: 'no', lang: l }, f);
  for (const f of ['ok', 'Ok gracias', 'sí pero en marzo', 'no me llegó', 'no quiero que me cobren', 'si me interesa el libro de Rafa', 'gracias', '👍', '', 'ya te dije que sí']) assert.strictEqual(wa.diceSiONo(f), null, f);
  puenteResp = HOJA_DICE({ respuesta: { ...HASTA, hice: 'si', nuevo: true } }); await post(conNombre({ from: '5215511111111', id: 'wamid.E1', type: 'text', text: { body: 'Sí' } }, 'Zoé')); assert.ok(/^Listo\. Cada lunes te abro un libro aquí\. Es gratis hasta el 1 de febrero/.test(aMeta()[0].text.body)); const p = deTipo('respuesta')[0]; assert.deepStrictEqual([p.valor, p.nombre, p.wamid, p.de, p.perfil, p.lang], ['si', 'Zoé', 'wamid.E1', 'c', 'adultos', 'es']);
  limpiar(); puenteResp = HOJA_DICE({ respuesta: { ok: true, hice: 'no', filas: 1, correo: true } }); await post(texto('No, gracias')); assert.ok(/^Listo: por WhatsApp ya no te llega nada más/.test(aMeta()[0].interactive.body.text)); limpiar(); puenteResp = HOJA_DICE({ respuesta: { ok: true, hice: 'no', filas: 0 } }); await post(texto('no')); assert.strictEqual(aMeta()[0].text.body, 'Está bien. Cuando quieras un libro, escribe «Quiero mi libro».', 'no estaba en la lista: no hay de qué darlo de baja');
  limpiar(); puenteResp = HOJA_DICE({ respuesta: { ok: false, error: 'sin_pregunta' } }); for (const f of ['sí', 'no']) await post(texto(f)); assert.strictEqual(aMeta().length, 0, 'nadie le preguntó'); limpiar(); puenteResp = HOJA_DICE({ respuesta: 'html' }); assert.strictEqual((await post(texto('sí'))).status, 500, 'no se pierde'); assert.strictEqual(aMeta().length, 0);
  limpiar(); puenteResp = HOJA_DICE({ respuesta: { ok: false, error: 'ya_tuvo' } }); await post(texto('sí')); assert.ok(/^Tus 28 días gratis ya pasaron/.test(aMeta()[0].interactive.body.text));
  limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: true }, respuesta: { ...HASTA, perfil: 'kids', hice: 'si' } }); await post(texto('Queremos un cuento')); await post(texto('sí')); assert.strictEqual(deTipo('respuesta')[0].perfil, 'kids', 'se acuerda de que era un cuento'); assert.ok(/les abro un cuento/.test(aMeta().at(-1).text.body));
});
await prueba('«Sí, quiero uno cada lunes», el mensaje ya escrito de triggui.com/si: queda en la hoja y la misma respuesta trae el primero, ya abierto; en los dos idiomas y en Kids; una sola vez', async () => {
  const { CADA_LUNES } = await import('../api/_eeuu.js'), dia = (d) => ({ ...HASTA, nuevo: true, ...d });
  for (const [dice, datos, cuerpo, boton, slug, app, puso] of [[CADA_LUNES.es, dia(), 'Listo. Te abrí el primero, y cada lunes te abro otro aquí. Es gratis hasta el 1 de febrero, sin datos de pago.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.', 'Pasa la página', 'libro-de-prueba', '?libro=', ['adultos', 'es', 'k']],
    [CADA_LUNES.en, dia({ lang: 'en' }), 'Done. I opened the first one for you, and every Monday I open another one here. Free until February 1, no payment details.\n\nTo change something or stop, write SETTINGS.', 'Turn the page', 'libro-de-prueba', '?libro=', ['adultos', 'en', 'k']],
    ['Queremos un cuento cada lunes', dia({ perfil: 'kids' }), 'Listo. Les abrí el primero, y cada lunes les abro otro aquí. Es gratis hasta el 1 de febrero, sin datos de pago.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.', 'Pasa la página', 'cuento-de-prueba', 'kids/?libro=', ['kids', 'es', 'c']]]) {
    limpiar(); puenteResp = HOJA_DICE({ apunta: datos, ofrece: { ok: true, preguntar: true } }); const m = conNombre({ from: '5215511111111', id: 'wamid.CL' + (++folio), type: 'text', text: { body: dice } }, 'Zoé 🌻'); await post(m); await post(m);
    const s = aMeta(); assert.strictEqual(s.length, 1, dice + ': un solo mensaje, y no se le vuelve a preguntar'); const i = s[0].interactive; assert.deepStrictEqual([i.type, i.body.text, i.action.parameters.display_text, i.footer], ['cta_url', cuerpo, boton, undefined]); assert.ok(i.header.image.link.includes('b=' + slug)); assert.ok(i.action.parameters.url.startsWith('https://app.triggui.com/' + app + slug + '&hoja=2') && i.action.parameters.url.endsWith('utm_content=si'), i.action.parameters.url);
    const p = deTipo('apunta'); assert.strictEqual(p.length, 1); assert.deepStrictEqual([p[0].tel, p[0].nombre, p[0].perfil, p[0].lang, p[0].de], ['5215511111111', 'Zoé 🌻', ...puso]); assert.strictEqual(deTipo('ofrece').length, 0); assert.strictEqual(loDemas().length, 1, 'medio minuto después, lo que también trae su libro');
  }
  for (const [f, q] of [['sí quiero uno cada lunes', ['es', undefined, true]], ['Quiero uno cada lunes', ['es', undefined, false]], ['Hola! Quiero un libro cada lunes, por favor', ['es', false, false]], ['me gustaría recibir un libro todos los lunes', ['es', false, false]], ['queremos un cuento los lunes', ['es', true, false]], ['yes, one every monday', ['en', undefined, true]], ['Hi, I want a book every Monday please', ['en', false, false]], ["We'd like a story every Monday", ['en', true, false]]]) { const r = wa.pideCadaLunes(f); assert.ok(r, f); assert.deepStrictEqual([r.lang, r.kids, r.liga], q, f); }
  for (const f of ['sí', 'cada lunes', 'Sí, cada lunes', 'every Monday', 'Quiero mi libro', 'no quiero uno cada lunes', 'quiero uno cada lunes pero en marzo', 'ya no quiero un libro cada lunes', '', 'uno']) assert.strictEqual(wa.pideCadaLunes(f), null, f);
});
await prueba('«Sí, quiero uno cada lunes»: si la hoja falla no se confirma y Meta repite; a quien ya le llega se le confirma sin otro libro; a quien ya tuvo sus 28 días, cómo seguir; desde Estados Unidos, su libro y por correo', async () => {
  for (const falla of [{ result: 'lock_timeout' }, 'html']) { limpiar(); puenteResp = HOJA_DICE({ apunta: falla }); assert.strictEqual((await post(texto('Sí, quiero uno cada lunes'))).status, 500); assert.strictEqual(aMeta().length, 0); }
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ...HASTA, ya: true } }); await post(texto('Sí, quiero uno cada lunes')); assert.deepStrictEqual(aMeta().map((m) => m.type + ' ' + m.text.body.split('\n')[0]), ['text Listo. Cada lunes te abro un libro aquí. Es gratis hasta el 1 de febrero, sin datos de pago.']);
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'ya_tuvo', lang: 'es' } }); await post(texto('Sí, quiero uno cada lunes')); assert.deepStrictEqual([aMeta().length, aMeta()[0].interactive.action.parameters.url], [1, 'https://triggui.com/seguir']);
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'tel' } }); assert.strictEqual((await post(texto('Sí, quiero uno cada lunes'))).status, 200); assert.strictEqual(aMeta().length, 0); assert.ok(/no pudo anotar/.test(errores.join()));
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ok: false, error: 'eeuu', lang: 'en' } }); await post(texto('Yes, one every Monday', 'wamid.UU' + (++folio), '15125550101')); let m = aMeta(); assert.strictEqual(m.length, 2); assert.deepStrictEqual([m[0].interactive.body.text, m[0].interactive.footer.text, m[1].interactive.body.text, m[1].interactive.action.parameters.url], ['I opened a book for you.', 'Free for 28 days in your email: triggui.com/en', 'Would you like a book every Monday? In the US it comes by email. The first 28 days are free.', 'https://triggui.com/en/?utm_source=whatsapp&utm_medium=correo#form']);
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ...HASTA, nuevo: true } }); catalogoA = []; await post(texto('Sí, quiero uno cada lunes')); assert.ok(/^Listo\. Cada lunes te abro un libro aquí/.test(aMeta()[0].text.body), 'sin catálogo, la confirmación sola');
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ...HASTA, nuevo: true }, ofrece: { ok: true, preguntar: true } }); await post(texto('Quiero mi libro')); const antes = aMeta().length; await post(texto('Quiero uno cada lunes')); m = aMeta(); assert.deepStrictEqual([m.length - antes, m.at(-1).type], [1, 'text'], 'se le acaba de abrir uno: solo se le confirma');
  limpiar(); puenteResp = HOJA_DICE({ apunta: { ...HASTA, nuevo: true } }); metaNo = (b) => !!(b.interactive || {}).header; await post(texto('Sí, quiero uno cada lunes')); assert.ok(/^Listo\. Te abrí el primero/.test(aMeta().at(-1).interactive.body.text) && !aMeta().at(-1).interactive.header, 'si Meta no quiere la imagen, el mismo mensaje sin ella');
});
await prueba('a quien ya tuvo sus 28 días y pide otro libro se le abre, y medio minuto después se le dice cómo seguir', async () => {
  for (const [pide, boton, url] of [['Quiero mi libro', 'Quiero seguir', 'https://triggui.com/seguir'], ['We want a story', 'Keep them coming', 'https://triggui.com/en/kids/seguir']]) { limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: false, tuvo: true } }); await post(texto(pide)); const m = aMeta(); assert.strictEqual(m.length, 2, pide); assert.deepStrictEqual([m[1].interactive.action.parameters.display_text, m[1].interactive.action.parameters.url, loDemas().length], [boton, url, 0]); }
});
await prueba('apuntarse desde un anuncio: queda de cuál vino, su «sí» lo dice, y lo que se le contesta no cuenta para el tope ni se calla por él (72 horas sin costo)', async () => {
  const REF = { source_type: 'ad', source_id: '120', headline: 'Triggui', body: 'Treinta segundos de un libro.', ctwa_clid: 'ARAkLk' }, llega = (x, o = {}) => conNombre({ from: '5215533333333', id: 'wamid.AD' + (++folio), type: 'text', text: { body: x }, referral: REF, ...o }, 'Leo');
  lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ ofrece: { ok: true, preguntar: true }, apunta: HASTA }); await post(llega('Hola')); const m = aMeta(); assert.strictEqual(m.length, 2); assert.strictEqual(botonesDe(m[1])[0][0], 'tgs|si|a|es|a'); const a = deTipo('anuncio')[0]; assert.deepStrictEqual([a.anuncio, a.titulo, a.clic, a.tel], ['120', 'Triggui', 'ARAkLk', '5215533333333']); assert.strictEqual(deTipo('cuenta').length, 0, 'no cuesta');
  await post(conNombre({ from: '5215533333333', id: 'wamid.SIA', type: 'interactive', context: { id: 'x' }, interactive: { type: 'button_reply', button_reply: { id: 'tgs|si|a|es|a', title: 'x' } } }, 'Leo')); assert.deepStrictEqual([deTipo('apunta')[0].de, deTipo('cuenta').length], ['a', 0]);
  limpiar(); lunesResp = LUNES_S; catalogoA = [LIBRO_S, LIBRO_A]; puenteResp = HOJA_DICE({ cuenta: { ok: true, tope: true }, ofrece: { ok: true, preguntar: true } }); await post(texto('Quiero mi libro')); limpiarLlamadas(); await post(texto('Quiero mi libro', 'wamid.X1', '5215544444444')); assert.strictEqual(aMeta().length, 0, 'se llegó al tope: nadie más hasta el día 1'); await post(llega('ok')); assert.strictEqual(aMeta().length, 2, 'a quien llega de un anuncio, sí');
  limpiar(); catalogoA = [LIBRO_S]; puenteResp = HOJA_DICE({ respuesta: { ok: false, error: 'sin_pregunta' } }); await post(llega('sí')); assert.strictEqual(aMeta()[0].interactive.type, 'cta_url', 'su primer mensaje fue «sí» y nadie le había preguntado: su libro'); await post(texto('sí')); assert.strictEqual(aMeta().length, 1);
  limpiar(); catalogoA = [LIBRO_S]; await post(llega('hola', { referral: { source_type: 'post', source_id: '9' } })); assert.strictEqual(deTipo('anuncio').length, 1); assert.ok(deTipo('cuenta').length > 0, 'una publicación no trae las 72 horas'); limpiar(); await post(texto('ajustes')); assert.strictEqual(deTipo('anuncio').length, 0);
});
if (fs.existsSync(AP) && fs.existsSync(PU)) await prueba('apuntarse: el robot entiende los botones que arma el Apps Script, y los dos dicen lo mismo', async () => {
  const ctx = vm.createContext({ Utilities: {}, waProp_: () => '', waSinAcentos_: (x) => x, WA_HOJA_ENVIOS: '', Logger: { log() {} } }); vm.runInContext(fs.readFileSync(PU, 'utf8'), ctx); vm.runInContext(fs.readFileSync(AP, 'utf8') + ';this.AP_BOTONES = AP_BOTONES; this.AP_PREGUNTA = AP_PREGUNTA; this.AP_DIAS = AP_DIAS;', ctx);
  for (const si of [true, false]) for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) assert.deepStrictEqual(wa.leerSi(ctx.apCarga_(si, cat, lang)), { si, kids: cat === 'kids', en: lang === 'en', de: 'l' });
  for (const [v, , dice, , boton] of PREGUNTAS) { const l = v.en ? 'en' : 'es', q = ctx.AP_PREGUNTA[(v.kids ? 'kids_' : '') + l]; assert.strictEqual(ctx.AP_BOTONES[l][0], boton); assert.ok(q.endsWith(dice.split('? ')[1]), 'los 28 días se dicen igual: ' + q); assert.ok(dice.includes(String(ctx.AP_DIAS)) && q.includes(String(ctx.AP_DIAS))); }
  assert.strictEqual(ctx.AP_BOTONES.es[1], 'No, gracias', 'el motivo que manda el robot es el que cuenta la hoja');
});

await prueba('/api/salud, para el vigía: solo fechas y nombres de funciones; con una pregunta distinta o si el cartero no contesta, nada', async () => {
  const { GET } = await import('../api/salud.js'), pide = async (mas = '') => { const r = await GET(new Request('https://triggui.com/api/salud' + mas)); const { llaves, plantillas, ...j } = await r.json(); return { s: r.status, c: r.headers.get('cache-control'), j, llaves }; };   // las llaves, en prueba-llaves.mjs
  puenteResp = { ok: true, correo: '2026-12-28', whatsapp: '2026-12-28', activadores: ['waEnviarLunes', 'enviarTrigguiLunes', 'enviarTrigguiLunes', '<b>', 5], personas: 49, tel: '5215511111111' }; let r = await pide(); assert.deepStrictEqual(r.j, { ok: true, correo: '2026-12-28', whatsapp: '2026-12-28', activadores: ['enviarTrigguiLunes', 'waEnviarLunes'] }); assert.ok(r.s === 200 && /s-maxage=600/.test(r.c)); assert.ok(Object.values(r.llaves).length === 5 && Object.values(r.llaves).every((x) => [true, false, null].includes(x))); assert.strictEqual(alPuente()[0].tipo, 'salud');
  limpiarLlamadas(); r = await pide('?v=1'); assert.deepStrictEqual([r.s, r.j, llamadas.length], [400, { ok: false }, 0], 'no se puede saltar lo guardado para cansar al cartero');
  for (const mala of ['html', { ok: false, error: 'clave' }]) { puenteResp = mala; r = await pide(); assert.deepStrictEqual([r.s, r.j, r.c], [503, { ok: false }, 'no-store']); } puenteResp = { ok: true, correo: 'ayer' }; assert.deepStrictEqual((await pide()).j, { ok: true, correo: '', whatsapp: '', activadores: [] });
});

console.log((process.exitCode ? 'FALLÓ' : 'Todo en verde') + ': ' + pasadas + ' pruebas pasadas.');
