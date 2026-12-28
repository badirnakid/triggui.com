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
let llamadas, hayPaginas, faltan, puenteResp, redCaida, catalogoA, puenteLento, metaNo, puertasResp, catalogoPuertas, catalogoCuentos;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  llamadas.push({ url, o });
  if (redCaida && o.method === 'HEAD') throw new Error('red');
  if (url.endsWith('contenido_manual.json')) return json({ libros: catalogoA.concat(catalogoPuertas) });
  if (url === 'https://app.triggui.com/puertas.json') return puertasResp ? json(puertasResp) : new Response('', { status: 404 });
  if (url.endsWith('contenido_kids.json')) return json({ libros: [LIBRO_K].concat(catalogoCuentos) });
  if (o.method === 'HEAD') return new Response(null, { status: (hayPaginas && !faltan.has(url)) ? 200 : 404 });
  if (url.startsWith('https://graph.facebook.com/')) {
    if (metaNo && metaNo(JSON.parse(o.body))) return json({ error: { code: 131009 } }, 400);
    return json({ messages: [{ id: 'wamid.R' }] });
  }
  if (url === ENV.WA_PUENTE_URL) {
    if (puenteLento) throw new Error('tiempo');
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
const aMeta = () => todoAMeta().filter((m) => m.status !== 'read');   // lo que recibe la persona; «leído y escribiendo…» va aparte
const botonesDe = (m) => m.interactive.action.buttons.map((b) => [b.reply.id, b.reply.title]);
const alPuente = () => llamadas.filter((l) => l.url === ENV.WA_PUENTE_URL).map((l) => Object.fromEntries(new URLSearchParams(l.o.body.toString())));
function limpiar() {
  llamadas = []; hayPaginas = true; faltan = new Set(); puenteResp = { ok: true }; redCaida = false; puenteLento = false; metaNo = null;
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
  for (const t of ['baja por favor', 'hola', 'no', 'Bajaaa']) await post(texto(t));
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

await prueba('C477, «kids» y «adultos»: el perfil por el puente y la confirmación con la liga de su edición', async () => {
  puenteResp = { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: 'Cuento', liga: LIGA_K };
  assert.strictEqual((await post(texto('Kids'))).status, 200);
  const p = alPuente()[0];
  assert.deepStrictEqual([p.tipo, p.tel, p.perfil, /^wamid\.IN\d+$/.test(p.wamid)], ['perfil', '5215511111111', 'kids', true]);
  assert.deepStrictEqual(aMeta()[0].interactive, { type: 'cta_url', header: { type: 'image', image: { link: 'https://app.triggui.com/kids/t/cuento-de-prueba/og.jpg' } },
    body: { text: 'Listo, ya están en Triggui Kids: desde ahora tus libros son para leer con tus niños.\n\nEl de esta semana: *Cuento*\n\nPara volver, escribe «adultos».' },
    action: { name: 'cta_url', parameters: { display_text: '📖 Abrirlo juntos', url: LIGA_K } } });
  limpiar();
  puenteResp = { ok: true, filas: 1, perfil: 'adultos', lang: 'en', titulo: 'Test book', liga: 'https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil' };
  await post(texto(' adults. '));
  assert.strictEqual(alPuente()[0].perfil, 'adultos');
  assert.deepStrictEqual([aMeta()[0].interactive.body.text, aMeta()[0].interactive.header.image.link, aMeta()[0].interactive.action.parameters.display_text],
    ["Done, you are back on Triggui for adults.\n\nThis week's: *Test book*\n\nFor Triggui Kids, write «kids».", 'https://app.triggui.com/t/libro-de-prueba/og_en.jpg', '📖 Open my book']);
  const otraVez = puenteResp;
  limpiar(); puenteResp = otraVez; metaNo = (x) => x.type === 'interactive';
  await post(texto('adults'));
  assert.ok(aMeta()[1].text.body.endsWith('https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil'), 'si Meta no acepta el botón, la liga va en el texto');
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
  assert.strictEqual(aMeta()[0].interactive.action.parameters.url, LIGA_K);
  assert.strictEqual((await post(c)).status, 200);
  assert.strictEqual(aMeta().length, 1, 'y no se manda dos veces');
});

// C849 · «Quiero mi libro» (opción A): la tarjeta de esta semana y el texto con sus ligas; sin hoja.
const LIBRO_S = Object.assign({}, LIBRO_A, { _slug: 'libro-de-la-semana', titulo: 'La semana', titulo_en: 'The week', autor: 'Ana Autora' });
const RUTA_S = 'https://app.triggui.com/t/libro-de-la-semana/';
const TEXTO_ES = '📚 El libro de esta semana: *La semana*, de Ana Autora.\n' +
  'La tarjeta: ' + RUTA_S + '?w=s&utm_content=quiero\n' +
  'La melodía: ' + RUTA_S + 'pieza/?w=s&utm_content=quiero\n' +
  'El video: ' + RUTA_S + 'video/?w=s&utm_content=quiero\n\n' +
  '¿Quieres los que siguen? 28 días gratis en tu correo: https://triggui.com/?utm_source=whatsapp&utm_medium=quiero#form\n' +
  'Para niños: https://triggui.com/kids/?utm_source=whatsapp&utm_medium=quiero';

await prueba('C849, «Quiero mi libro»: la tarjeta del primer libro del correo y botones para seguir, uno con el de niños; la hoja no se toca', async () => {
  catalogoA = [LIBRO_S, LIBRO_A];
  assert.strictEqual((await post(texto('Quiero mi libro'))).status, 200);
  const [tarjeta, sigue] = aMeta();
  assert.deepStrictEqual(tarjeta.image, { link: RUTA_S + 'tarjeta.png', caption: '🌓 Segunda frase.' });
  assert.strictEqual(sigue.interactive.body.text, '📚 El libro de esta semana: *La semana*, de Ana Autora.\n\n¿Quieres los que siguen? 28 días gratis en tu correo: https://triggui.com/?utm_source=whatsapp&utm_medium=quiero#form');
  assert.deepStrictEqual(botonesDe(sigue).map((b) => b[0]), ['tg2|melodia|a|libro-de-la-semana|es|0|0|t|q', 'tg2|video|a|libro-de-la-semana|es|0|0|t|q', 'tg2|tarjeta|k|cuento-de-prueba|es|0|0||q']);
  assert.strictEqual(botonesDe(sigue)[2][1], '🧸 Uno para niños');
  assert.deepStrictEqual(alPuente(), [{ action: 'wa_puente', clave: ENV.WA_PUENTE_CLAVE, tipo: 'cuenta', n: '2' }], 'solo suma dos respuestas al mes, sin decir de quién');
  limpiar(); catalogoA = [LIBRO_S];
  await post(deChat('tg2|melodia|a|libro-de-la-semana|es|0|0|t|q'));
  assert.ok(aMeta()[0].interactive.action.parameters.url.endsWith('?w=s&utm_content=quiero'), 'se mide como «quiero»');
  assert.strictEqual(alPuente().length, 0, 'y sus toques tampoco se anotan');
  limpiar(); catalogoA = [LIBRO_S]; metaNo = (m) => m.type === 'interactive';
  await post(texto('Quiero mi libro'));
  assert.strictEqual(aMeta()[2].text.body, TEXTO_ES, 'si Meta no acepta los botones, el texto con todas las ligas');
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
  await post(texto('¿cuánto cuesta?'));
  assert.strictEqual(aMeta().length, 0, 'una frase distinta le llega a Badir');
});

await prueba('C849, en inglés: la tarjeta en inglés con su frase y el texto con las ligas en inglés', async () => {
  catalogoA = [LIBRO_S];
  await post(texto('I want my book'));
  assert.deepStrictEqual(aMeta()[0].image, { link: RUTA_S + 'tarjeta_en.png', caption: 'Second phrase.' });
  assert.strictEqual(aMeta()[1].interactive.body.text, '📚 This week\'s book: *The week*, by Ana Autora.\n\nWant the next ones? Free for 28 days in your email: https://triggui.com/en/?utm_source=whatsapp&utm_medium=quiero#form');
  assert.strictEqual(botonesDe(aMeta()[1])[2][1], '🧸 One for kids');
});

// C1068: con un libro completo (sus cuatro palabras, líneas y colores), «Quiero mi libro» llega cerrado y pregunta dónde abrirlo, como los lunes.
const CERRADO = { palabras: ['calma', 'rumbo', 'pausa', 'luz'], palabras_en: ['calm', 'course', 'pause', 'light'], frases: ['🗺️ Línea uno.', '🌓 Línea dos.', '✋ Línea tres.', '🌱 Línea cuatro.'], frases_en: ['🗺️ Line one.', '🌓 Line two.', '✋ Line three.', '🌱 Line four.'], colores: ['#112233', '#223344', '#334455', '#445566'] };
const LIBRO_C = Object.assign({}, LIBRO_S, CERRADO, { _slug: 'libro-cerrado', titulo: 'El cerrado', titulo_en: 'The closed one' }), CUENTO_C = Object.assign({}, LIBRO_K, CERRADO, { _slug: 'cuento-cerrado', titulo: 'El cuento', titulo_en: 'The story', tarjeta_en: { titulo: 'x' }, autor: 'Eva' });
await prueba('C1068, «Quiero mi libro»: llega cerrado, pregunta dónde abrirlo y dice cómo llegan los que siguen; al tocar, su página y con qué seguir', async () => {
  catalogoA = [LIBRO_C, LIBRO_A]; await post(texto('Quiero mi libro')); let m = aMeta(); assert.strictEqual(m.length, 1, 'un solo mensaje'); let i = m[0].interactive;
  assert.strictEqual(i.header.image.link, 'https://triggui.com/api/hoja?b=libro-cerrado&p=0&c=1'); assert.strictEqual(i.body.text, '📚 Aquí está el libro de esta semana, todavía cerrado.\n\n*¿Dónde lo abro?*'); assert.deepStrictEqual(i.footer, { text: '28 días gratis en tu correo: triggui.com' });
  assert.deepStrictEqual(botonesDe(m[0]), [['tp2|1|quiero|libro-cerrado', 'Al principio'], ['tp2|2|quiero|libro-cerrado', 'A la mitad'], ['tp2|4|quiero|libro-cerrado', 'Casi al final']]); assert.deepStrictEqual(alPuente().map(({ tipo, n, tel }) => [tipo, n, tel]), [['cuenta', '1', undefined]], 'solo suma una respuesta');
  limpiar(); catalogoA = [LIBRO_C, LIBRO_A]; const c = deChat('tp2|2|quiero|libro-cerrado', 'wamid.DONDE'); await post(c); await post(c); m = aMeta(); assert.strictEqual(m.length, 2, 'su página y con qué seguir, una sola vez'); i = m[0].interactive; assert.strictEqual(i.header.image.link, 'https://triggui.com/api/hoja?b=libro-cerrado&p=2');
  assert.strictEqual(i.body.text, 'Te tocó esta página de *El cerrado*, de Ana Autora.\n\nSi te acordaste de alguien, mándasela.'); assert.strictEqual(i.action.parameters.display_text, '📖 Abrir mi libro'); assert.ok(i.action.parameters.url.startsWith('https://app.triggui.com/?libro=libro-cerrado&hoja=2&de=whatsapp&lang=es'));
  assert.strictEqual(m[1].interactive.body.text, '¿Quieres los que siguen? 28 días gratis en tu correo: https://triggui.com/?utm_source=whatsapp&utm_medium=quiero#form\n\nY hoy, ¿con qué sigues?'); assert.deepStrictEqual(botonesDe(m[1]).map((b) => b[0]), ['tg2|melodia|a|libro-cerrado|es|0|0|t|q', 'tg2|video|a|libro-cerrado|es|0|0|t|q', 'tg2|tarjeta|k|cuento-de-prueba|es|0|0||q']);
  assert.deepStrictEqual(alPuente().map(({ tipo, n, tel }) => [tipo, n, tel]), [['cuenta', '2', undefined]], 'de quien lo pide no se anota nada');
});
await prueba('C1068, en inglés, en Kids y el de la otra lista: cada quien con sus palabras, y caben en Meta', async () => {
  catalogoA = [LIBRO_C, LIBRO_A]; await post(texto('I want my book')); let m = aMeta(); assert.strictEqual(m[0].interactive.body.text, '📚 This week\'s book is here, still closed.\n\n*Where should I open it?*'); assert.deepStrictEqual(botonesDe(m[0])[1], ['tp2|2|quiero|libro-cerrado|en', 'In the middle']);
  limpiar(); catalogoA = [LIBRO_C]; await post(deChat('tp2|4|quiero|libro-cerrado|en')); m = aMeta(); assert.ok(m[0].interactive.header.image.link.endsWith('p=4&i=en') && m[0].interactive.body.text.startsWith('You got this page of *The closed one*, by Ana Autora.')); assert.strictEqual(m[1].interactive.body.text, 'Want the next ones? Free for 28 days in your email: https://triggui.com/en/?utm_source=whatsapp&utm_medium=quiero#form\n\nAnd today, what comes next?');
  limpiar(); catalogoA = [LIBRO_C]; catalogoCuentos = [CUENTO_C]; await post(deChat('tg2|tarjeta|k|cuento-cerrado|es|0|0||q')); m = aMeta(); assert.strictEqual(m.length, 1); assert.strictEqual(m[0].interactive.body.text, '🧸 Aquí está el cuento de esta semana, todavía cerrado.\n\n*¿Dónde lo abrimos?*'); assert.strictEqual(botonesDe(m[0])[0][0], 'tp2|1|quiero|cuento-cerrado|k'); assert.ok(m[0].interactive.header.image.link.endsWith('p=0&k=1&c=1'));
  limpiar(); catalogoA = [LIBRO_C]; catalogoCuentos = [CUENTO_C]; await post(deChat('tp2|1|quiero|cuento-cerrado|k')); m = aMeta(); assert.ok(m[0].interactive.body.text.startsWith('Les tocó esta página de *El cuento*, de Eva.')); assert.ok(/^¿Quieren los que siguen\?.+#form\n\nY hoy, ¿con qué siguen\?$/s.test(m[1].interactive.body.text)); assert.deepStrictEqual(botonesDe(m[1]).pop(), ['tg2|tarjeta|a|libro-cerrado|es|0|0||q', '📚 Uno para mí']);
  for (const kids of [false, true]) for (const en of [false, true]) { const x = wa.armarCerrado({ regalo: 'quiero', en, kids }, kids ? CUENTO_C : LIBRO_C)[0].interactive; assert.ok([...x.footer.text].length <= 60 && x.action.buttons.length === 3, x.footer.text); assert.ok(x.footer.text.endsWith('triggui.com' + (en ? '/en' : '') + (kids ? '/kids' : ''))); for (const b of x.action.buttons) { assert.ok([...b.reply.title].length <= 20); assert.ok(wa.leerLugar(b.reply.id)); } }
  assert.strictEqual(wa.armarCerrado({ regalo: 'frase', puerta: 'clima', animo: 1 }, LIBRO_C, PUERTAS)[0].interactive.footer, undefined, 'al que ya le llega los lunes no se le dice');
});
await prueba('C1068, si Meta no acepta la imagen, los mismos botones; si no acepta los botones, su tarjeta y las ligas, como antes', async () => {
  catalogoA = [LIBRO_C]; metaNo = (m) => m.type === 'interactive' && !!m.interactive.header; await post(texto('Quiero mi libro')); let m = aMeta(); assert.strictEqual(m.length, 2); assert.ok(!m[1].interactive.header && botonesDe(m[1]).length === 3);
  limpiar(); catalogoA = [LIBRO_C]; metaNo = (m) => m.type === 'interactive'; await post(texto('Quiero mi libro')); m = aMeta(); assert.ok(m.some((x) => x.type === 'image' && x.image.link.endsWith('/t/libro-cerrado/tarjeta.png')) && /28 días gratis/.test(m[m.length - 1].text.body));
});

await prueba('«Queremos un cuento», de la página de Kids: la tarjeta del primero de Kids, su melodía, el libro y uno para quien lo lee; con su liga de Kids', async () => {
  catalogoA = [LIBRO_S];
  await post(texto('Queremos un cuento'));
  const [tarjeta, sigue] = aMeta();
  assert.ok(/^https:\/\/app\.triggui\.com\/kids\/t\/cuento-de-prueba\/tarjeta\.png$/.test(tarjeta.image.link), tarjeta.image.link);
  assert.ok(/^🧸 El cuento de esta semana: \*/.test(sigue.interactive.body.text) && /¿Quieren los que siguen\? 28 días gratis en tu correo: https:\/\/triggui\.com\/kids\/\?utm_source=whatsapp&utm_medium=quiero#form$/.test(sigue.interactive.body.text), sigue.interactive.body.text);
  const b = botonesDe(sigue); assert.ok(b.every(([, t]) => [...t].length <= 20), 'hasta 20 letras'); assert.ok(!b.some(([c]) => /\|video\|/.test(c)), 'Kids no manda video');
  assert.deepStrictEqual(b[b.length - 1], ['tg2|tarjeta|a|libro-de-la-semana|es|0|0||q', '📚 Uno para mí']);
  assert.deepStrictEqual(alPuente(), [{ action: 'wa_puente', clave: ENV.WA_PUENTE_CLAVE, tipo: 'cuenta', n: '2' }], 'solo suma dos respuestas al mes, sin decir de quién');
});

await prueba('C849, dice solo lo que el libro trae, y sin sus páginas usa las mismas salidas que los botones', async () => {
  const solo = Object.assign({}, LIBRO_S, { autor: '', _musica: { candidatos: [] }, _video: { candidatos: [] } });
  let l = await wa.ligasDelLibro(solo, false);
  assert.deepStrictEqual(l, { tarjeta: RUTA_S + '?w=s&utm_content=quiero', melodia: '', video: '' });
  assert.strictEqual(wa.textoSuLibro(solo, false, l).split('\n\n')[0], '📚 El libro de esta semana: *La semana*.\nLa tarjeta: ' + RUTA_S + '?w=s&utm_content=quiero');
  hayPaginas = false;
  l = await wa.ligasDelLibro(LIBRO_S, false);
  assert.deepStrictEqual(l, { tarjeta: RUTA_S + '?w=s&utm_content=quiero', melodia: RUTA_S + '?w=s&utm_content=quiero&p=1&m=0', video: 'https://youtu.be/vid1' });
});

await prueba('C849, sin catálogo no contesta (le llega a Badir); Meta repite el aviso: se contesta una vez', async () => {
  catalogoA = [];
  await post(texto('Quiero mi libro'));
  assert.strictEqual(aMeta().length, 0);
  assert.ok(errores.some((e) => e.includes('sin catálogo')));
  limpiar(); catalogoA = [LIBRO_S];
  const c = texto('Quiero mi libro', 'wamid.REPETIDO');
  await post(c); await post(c);
  assert.strictEqual(aMeta().length, 2, 'la tarjeta y el texto, una sola vez');
});

// ─────────────── las puertas del lunes (C1030) ───────────────
const LIBRO_P = (slug, titulo) => ({ _slug: slug, titulo, autor: 'Autora', frases: ['Frase cero.', 'Frase uno.', 'Frase dos.', 'Frase tres.'], _musica: LIBRO_A._musica, _video: LIBRO_A._video });
const PUERTA = (animo, puerta, regalo, slug, cual = 1) => ['tp1', animo, puerta, regalo, slug, cual].join('|');
const URL_LIBRO = (slug) => 'https://app.triggui.com/t/' + slug + '/?w=s&utm_content=puerta';

await prueba('la puerta: un toque, un libro, un botón, y ahí termina; lo primero que dice contesta a cómo llegó', async () => {
  catalogoPuertas = [LIBRO_P('why-we-sleep', 'Why We Sleep')]; puenteResp = { ok: true, vez: 1, primero: 'why-we-sleep' };
  assert.strictEqual((await post(boton(PUERTA(1, 'clima', 'frase', 'why-we-sleep')))).status, 200);
  const m = aMeta(); assert.strictEqual(m.length, 1, 'un solo mensaje');
  assert.strictEqual(m[0].interactive.type, 'cta_url'); assert.strictEqual(m[0].interactive.header.image.link, 'https://app.triggui.com/t/why-we-sleep/og.jpg');
  const n = [...PUERTAS.libros[1], ...PUERTAS.reserva[1]].find((x) => x[0] === 'why-we-sleep')[1], f = ['Frase cero.', 'Frase uno.', 'Frase dos.', 'Frase tres.'][n];
  assert.strictEqual(m[0].interactive.body.text, 'Con nubes se lee más rico.\n\n' + f + '\n\n*Why We Sleep*, de Autora');
  assert.deepStrictEqual(m[0].interactive.action.parameters, { display_text: '📖 Quiero el libro', url: URL_LIBRO('why-we-sleep') });
  const p = alPuente(); assert.strictEqual(p.length, 1); assert.deepStrictEqual([p[0].tipo, p[0].tel, p[0].wamid, p[0].animo, p[0].puerta, p[0].slug, p[0].cual], ['puerta', '5215511111111', 'wamid.T1', '1', 'clima', 'why-we-sleep', '1']); assert.ok(/^wamid\.IN/.test(p[0].toque));
});

await prueba('la puerta: si la frase de la imagen no va con ese ánimo, sale la imagen con otra de sus frases', async () => {
  const suya = [...PUERTAS.libros[3], ...PUERTAS.reserva[3]].find((x) => x[2]); assert.ok(suya, 'hay al menos un libro con imagen propia'); catalogoPuertas = [LIBRO_P(suya[0], 'Su Libro')]; puenteResp = { ok: true, vez: 1 };
  await post(boton(PUERTA(3, 'clima', 'frase', suya[0]))); assert.strictEqual(aMeta()[0].interactive.header.image.link, 'https://app.triggui.com/lunes/libros/' + suya[0] + '.jpg'); assert.strictEqual(aMeta()[0].interactive.action.parameters.url, URL_LIBRO(suya[0]));
});

await prueba('la puerta: el regalo cambia de forma (melodía o reto de papel) y siempre acaba en un botón', async () => {
  catalogoPuertas = [LIBRO_P('esencialismo', 'Esencialismo')]; puenteResp = { ok: true, vez: 1 };
  await post(boton(PUERTA(2, 'clima', 'melodia', 'esencialismo'))); let m = aMeta()[0].interactive;
  assert.strictEqual(m.header.image.link, 'https://app.triggui.com/t/esencialismo/pieza_og.jpg'); assert.strictEqual(m.action.parameters.url, 'https://app.triggui.com/t/esencialismo/pieza/?w=s&utm_content=puerta');
  assert.ok(m.body.text.startsWith('Que el viento te pase la página.\n\nTu libro de hoy se oye primero.')); assert.ok(/🎧 \*C1\*\nA1\n\nAsí suena \*Esencialismo\*, de Autora\.$/.test(m.body.text));
  limpiar(); catalogoPuertas = [LIBRO_P('esencialismo', 'Esencialismo')]; puenteResp = { ok: true, vez: 1 };
  await post(boton(PUERTA(2, 'clima', 'reto', 'esencialismo'))); m = aMeta(); assert.strictEqual(m.length, 1);
  assert.ok(/toma el libro que tengas más cerca, ábrelo donde caiga y lee una sola línea/.test(m[0].interactive.body.text)); assert.strictEqual(m[0].interactive.header, undefined); assert.strictEqual(m[0].interactive.action.parameters.url, URL_LIBRO('esencialismo'));
  limpiar(); const mudo = LIBRO_P('esencialismo', 'Esencialismo'); mudo._musica = null; catalogoPuertas = [mudo]; puenteResp = { ok: true, vez: 1 };
  await post(boton(PUERTA(2, 'clima', 'melodia', 'esencialismo'))); assert.strictEqual(aMeta()[0].interactive.header.image.link, 'https://app.triggui.com/t/esencialismo/og.jpg', 'sin melodía, su frase');
});

await prueba('la puerta: todas caben en lo que pide Meta, con cualquier regalo', async () => {
  for (const k of Object.keys(PUERTAS.puertas)) for (const animo of [1, 2, 3]) for (const regalo of ['frase', 'melodia', 'reto']) {
    limpiar(); const libro = LIBRO_P('l', 'T'.repeat(120)); libro.frases = libro.frases.map(() => 'x'.repeat(400)); const [a, b] = await wa.armarPuerta({ animo, puerta: k, regalo, slug: 'l', cual: 1 }, libro, PUERTAS);
    assert.ok(a.interactive.body.text.length <= 1024 && [...a.interactive.action.parameters.display_text].length <= 20); assert.ok(a.interactive.body.text.startsWith(PUERTAS.puertas[k].ecos[animo - 1])); assert.ok(b);
  }
});

await prueba('la puerta: al segundo toque se le recuerda su libro; al tercero, nada; un aviso repetido no manda dos', async () => {
  catalogoPuertas = [LIBRO_P('why-we-sleep', 'Why We Sleep'), LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 2, primero: 'why-we-sleep' };
  await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.deepStrictEqual(aMeta().map((m) => m.text.body), ['Uno por lunes: hoy te encontró *Why We Sleep*, de Autora.\n\nEl próximo hay otra pregunta.']);
  for (const r of [{ ok: true, vez: 3, primero: 'why-we-sleep' }, { ok: true, repetido: true, vez: 1 }, { ok: true, tope: true }]) { limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = r; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta().length, 0, JSON.stringify(r)); }
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; const c = boton(PUERTA(3, 'clima', 'frase', 'grit'), 'wamid.MISMO'); await post(c); await post(c); assert.strictEqual(aMeta().length, 1);
});

await prueba('la puerta: si la hoja tarda, si falta puertas.json, si el libro ya no está o si Meta no quiere la imagen, su libro sale igual', async () => {
  catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteLento = true; await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); assert.strictEqual(aMeta().length, 1, 'sin la hoja, su libro y ninguna Espiral a medias');
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puertasResp = null; puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta()[0].interactive.body.text, 'Frase cero.\n\n*Grit*, de Autora');
  limpiar(); puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(3, 'clima', 'frase', 'ya-no-existe'))); assert.ok(/\*Libro de prueba\*, de Ana Autora/.test(aMeta()[0].interactive.body.text), 'el de la semana');
  limpiar(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; puenteResp = { ok: true, vez: 1 }; metaNo = (m) => m.type === 'interactive'; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); const t = aMeta().pop(); assert.strictEqual(t.type, 'text'); assert.ok(t.text.body.endsWith(URL_LIBRO('grit')));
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

if (PUERTAS.en) await prueba('la puerta en inglés: su libro, su frase, su imagen y su página en inglés; la melodía y el reto, también', async () => {
  const I = PUERTAS.puertas.clima.en, de = (s) => [...PUERTAS.en.libros[2], ...PUERTAS.en.reserva[2]].find((x) => x[0] === s), L = ['Line zero.', 'Line one.', 'Line two.', 'Line three.'];
  const pon = () => { limpiar(); catalogoPuertas = [LIBRO_I('esencialismo', 'Esencialismo', 'Essentialism'), LIBRO_I('conciencia', 'Conciencia', 'Awareness')]; puenteResp = { ok: true, vez: 1 }; };
  pon(); await post(boton(PUERTA_I(2, 'clima', 'frase', 'esencialismo'))); let m = aMeta(); assert.strictEqual(m.length, 1); m = m[0].interactive; assert.ok(de('esencialismo')[2]);
  assert.strictEqual(m.header.image.link, 'https://app.triggui.com/lunes/libros/en/esencialismo.jpg'); assert.strictEqual(m.body.text, I.ecos[1] + '\n\n' + L[de('esencialismo')[1]] + '\n\n*Essentialism*, by Autora'); assert.deepStrictEqual(m.action.parameters, { display_text: '📖 I want the book', url: 'https://app.triggui.com/t/esencialismo/en/?w=s&utm_content=puerta' });
  assert.deepStrictEqual([alPuente()[0].puerta, alPuente()[0].slug, alPuente()[0].animo], ['clima', 'esencialismo', '2'], 'se anota igual');
  pon(); await post(boton(PUERTA_I(2, 'clima', 'frase', 'conciencia'))); assert.ok(!de('conciencia')[2]); assert.strictEqual(aMeta()[0].interactive.header.image.link, 'https://app.triggui.com/t/conciencia/og_en.jpg');
  pon(); await post(boton(PUERTA_I(2, 'clima', 'melodia', 'conciencia'))); m = aMeta()[0].interactive; assert.strictEqual(m.body.text, I.ecos[1] + '\n\nToday you hear your book first.\n\n🎧 *C1*\nA1\n\nThis is how it sounds: *Awareness*, by Autora.'); assert.strictEqual(m.action.parameters.display_text, '🎧 Hear my book');
  pon(); await post(boton(PUERTA_I(2, 'clima', 'reto', 'conciencia'))); m = aMeta()[0].interactive; assert.ok(/^.+\n\nToday the challenge is on paper: take the book closest to you/.test(m.body.text) && !ESP.test(m.body.text), m.body.text);
  pon(); puenteResp = { ok: true, vez: 2, primero: 'conciencia' }; await post(boton(PUERTA_I(2, 'clima', 'frase', 'esencialismo'))); assert.deepStrictEqual(aMeta().map((x) => x.text.body), ["One per Monday: today's is *Awareness*, by Autora.\n\nNext Monday, another question."]);
});

if (PUERTAS.en) await prueba('la puerta en inglés: todas caben en lo que pide Meta, con cualquier regalo, y ninguna dice nada en español', async () => {
  for (const k of Object.keys(PUERTAS.puertas)) for (const animo of [1, 2, 3]) for (const regalo of ['frase', 'melodia', 'reto']) {
    limpiar(); const libro = LIBRO_I('l', 'Título', 'T'.repeat(120)); libro.frases_en = libro.frases_en.map(() => 'x'.repeat(400)); const formas = await wa.armarPuerta({ animo, puerta: k, regalo, slug: 'l', cual: 1, en: true }, libro, PUERTAS); assert.ok(formas.length >= 2);
    for (const x of formas) { const t = x.text ? x.text.body : x.interactive.body.text, u = x.text ? '' : x.interactive.action.parameters.display_text; assert.ok(t.length <= (x.text ? 4096 : 1024) && [...u].length <= 20); assert.ok(t.startsWith(PUERTAS.puertas[k].en.ecos[animo - 1]) && !ESP.test(t + u), t + u); }
  }
});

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

if (PUERTAS.kids) await prueba('la puerta en Kids: su cuento, su frase, su imagen y su página de Kids; habla de ustedes, en los dos idiomas', async () => {
  for (const en of [false, true]) {
    const I = en ? PUERTAS.puertas.clima.kids.en : PUERTAS.puertas.clima.kids, listas = en ? PUERTAS.kids.en : PUERTAS.kids, n = [...listas.libros[2], ...listas.reserva[2]].find((x) => x[0] === 'nadarin')[1], L = en ? ['Line zero.', 'Line one.', 'Line two.', 'Line three.'] : ['Frase cero.', 'Frase uno.', 'Frase dos.', 'Frase tres.'];
    const pon = () => { limpiar(); catalogoCuentos = [CUENTO('nadarin', 'Nadarín', 'Swimmy'), CUENTO('olivia', 'Olivia', 'Olivia')]; catalogoPuertas = [LIBRO_I('nadarin', 'NO ES ESTE', 'NOT THIS ONE')]; puenteResp = { ok: true, vez: 1 }; }, toca = (...a) => post(boton(PUERTA_K(en, ...a)));
    const de = en ? '*Swimmy*, by Cuentista' : '*Nadarín*, de Cuentista', pagina = 'https://app.triggui.com/kids/t/nadarin/' + (en ? 'en/' : '') + '?w=s&utm_content=puerta';
    pon(); await toca(2, 'clima', 'frase', 'nadarin'); let m = aMeta(); assert.strictEqual(m.length, 1, 'un solo mensaje'); m = m[0].interactive;
    assert.strictEqual(m.header.image.link, 'https://app.triggui.com/kids/t/nadarin/' + (en ? 'og_en.jpg' : 'og.jpg')); assert.strictEqual(m.body.text, I.ecos[1] + '\n\n' + L[n] + '\n\n' + de); assert.deepStrictEqual(m.action.parameters, { display_text: en ? '📖 We want the book' : '📖 Queremos el libro', url: pagina });
    assert.deepStrictEqual([alPuente()[0].tipo, alPuente()[0].puerta, alPuente()[0].slug, alPuente()[0].animo], ['puerta', 'clima', 'nadarin', '2'], 'se anota igual');
    pon(); await toca(2, 'clima', 'melodia', 'nadarin'); m = aMeta()[0].interactive; assert.strictEqual(m.header.image.link, 'https://app.triggui.com/kids/t/nadarin/pieza_og.jpg'); assert.deepStrictEqual(m.action.parameters, { display_text: en ? '🎧 Hear it together' : '🎧 Oírlo juntos', url: 'https://app.triggui.com/kids/t/nadarin/pieza/?w=s&utm_content=puerta' });
    assert.strictEqual(m.body.text, I.ecos[1] + '\n\n' + (en ? "Today's story starts with its music." : 'El cuento de hoy se oye primero.') + '\n\n🎧 *C1*\nA1\n\n' + (en ? 'This is how it sounds: ' : 'Así suena ') + de + '.');
    pon(); await toca(2, 'clima', 'reto', 'nadarin'); m = aMeta()[0].interactive; assert.ok((en ? /take the story closest to you, open it anywhere and read one line out loud/ : /tomen el cuento que tengan más cerca, ábranlo donde caiga y lean una sola línea en voz alta/).test(m.body.text)); assert.strictEqual(m.action.parameters.url, pagina); assert.ok(!(en ? ESP : TUTEO).test(m.body.text.slice(I.ecos[1].length)), m.body.text);   // lo primero se le dice al niño, de tú
    pon(); puenteResp = { ok: true, vez: 2, primero: 'olivia' }; await toca(2, 'clima', 'frase', 'nadarin'); assert.deepStrictEqual(aMeta().map((x) => x.text.body), [en ? "One per Monday: today's is *Olivia*, by Cuentista.\n\nNext Monday, another question." : 'Uno por lunes: hoy los encontró *Olivia*, de Cuentista.\n\nEl próximo hay otra pregunta.']);
    limpiar(); puenteResp = { ok: true, vez: 1 }; await toca(2, 'clima', 'frase', 'ya-no-existe'); assert.ok(aMeta()[0].interactive.body.text.includes('*Cuento*') && aMeta()[0].interactive.action.parameters.url.startsWith('https://app.triggui.com/kids/t/cuento-de-prueba/'), 'si ya no está, el cuento de la semana, no el libro de adultos');
  }
});

if (PUERTAS.kids) await prueba('la puerta en Kids: todas caben en lo que pide Meta, con cualquier regalo, y cada una en su idioma', async () => {
  for (const en of [false, true]) for (const k of Object.keys(PUERTAS.puertas)) for (const animo of [1, 2, 3]) for (const regalo of ['frase', 'melodia', 'reto']) {
    limpiar(); const libro = CUENTO('l', 'T'.repeat(120), 'T'.repeat(120)); libro.frases = libro.frases_en = ['x', 'x', 'x', 'x'].map(() => 'x'.repeat(400)); const formas = await wa.armarPuerta({ animo, puerta: k, regalo, slug: 'l', cual: 1, en, kids: true }, libro, PUERTAS), K = PUERTAS.puertas[k].kids; assert.ok(formas.length >= 2);
    for (const x of formas) { const t = x.text ? x.text.body : x.interactive.body.text, u = x.text ? '' : x.interactive.action.parameters.display_text, eco = (en ? K.en : K).ecos[animo - 1]; assert.ok(t.length <= (x.text ? 4096 : 1024) && [...u].length <= 20); assert.ok(t.startsWith(eco)); assert.ok(!(en ? ESP : TUTEO).test(t.slice(eco.length) + u), t + u); }
  }
});

if (PUERTAS.kids) await prueba('la Espiral de Kids: sus cuatro lunes con sus cuentos, su dibujo y la invitación a los planes de Kids; si antes recibía la de adultos, su libro también sale', async () => {
  const camino = [{ a: '1', p: 'clima', s: 'frederick' }, { a: '2', p: 'pila', s: 'esencialismo' }, { a: '2', p: 'no-existe', s: 'ya-no-existe' }, { a: '3', p: 'animal', s: 'el-grufalo' }], K = PUERTAS.puertas, pon = () => { limpiar(); catalogoCuentos = [CUENTO('frederick', 'Frederick', 'Frederick'), CUENTO('el-grufalo', 'El grúfalo', 'The Gruffalo')]; catalogoPuertas = [LIBRO_I('esencialismo', 'Esencialismo', 'Essentialism')]; };
  pon(); puenteResp = { ok: true, vez: 1, camino, miembro: false, nombre: 'Ana' }; await post(boton(PUERTA_K(false, 3, 'animal', 'frase', 'el-grufalo', 4))); let m = aMeta(); assert.strictEqual(m.length, 3);
  assert.deepStrictEqual(m[1].image, { link: 'https://app.triggui.com/lunes/espiral/kids/1223.jpg', caption: `🌀 Ana, así llegaron estos cuatro lunes, y esto los encontró:\n\n1. ${K.clima.kids.toques[0]}: *Frederick*\n2. ${K.pila.kids.toques[1]}: *Esencialismo*\n3. un cuento\n4. ${K.animal.kids.toques[2]}: *El grúfalo*` });
  assert.strictEqual(m[2].interactive.body.text, '¿Seguimos?\n\nCada lunes, una pregunta distinta para hacer en voz alta y un cuento que le queda a cómo llegan.'); assert.deepStrictEqual(m[2].interactive.action.parameters, { display_text: '🌀 Sí, sigamos', url: 'https://triggui.com/kids/?utm_source=whatsapp&utm_medium=espiral#planes' });
  pon(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: false, nombre: '' }; await post(boton(PUERTA_K(true, 3, 'animal', 'frase', 'el-grufalo', 4))); m = aMeta(); assert.strictEqual(m[1].image.link, 'https://app.triggui.com/lunes/espiral/kids/en/23.jpg'); assert.ok(/^🌀 This is how you showed up these two Mondays/.test(m[1].image.caption) && /1\. a story\n2\. [^:]+: \*The Gruffalo\*$/.test(m[1].image.caption), m[1].image.caption); assert.strictEqual(m[2].interactive.action.parameters.url, 'https://triggui.com/en/kids/?utm_source=whatsapp&utm_medium=espiral#planes');
  pon(); puenteResp = { ok: true, vez: 1, camino: camino.slice(2), miembro: true, nombre: '' }; await post(boton(PUERTA_K(false, 3, 'animal', 'frase', 'el-grufalo', 4))); assert.strictEqual(aMeta().length, 2, 'quien paga no recibe la invitación');
});

// ─────────────── abre tu libro (C1059, 27 de diciembre de 2026) ───────────────
const SE_ABRE = (x, palabras = ['calma', 'valor', 'pausa', 'luz']) => ({ ...x, palabras, palabras_en: palabras === null ? null : palabras.map((w) => ({ calma: 'calm', valor: 'courage', pausa: 'pause', luz: 'light', soledad: 'loneliness', culpa: 'guilt', sufrimiento: 'suffering' }[w] || w)), colores: ['#112233', '#445566', '#778899', '#AABBCC'] });
const A_LAS = (h) => new Date('2026-12-28T' + String(h).padStart(2, '0') + ':30:00-06:00');
await prueba('abre tu libro: el primer toque trae el libro cerrado y pregunta dónde; el segundo lo abre ahí, con un botón a esa misma página en la app', async () => {
  const ECO = () => wa.ecoDe(PUERTAS.puertas.clima, 1); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = { ok: true, vez: 1 }; await post(boton(PUERTA(1, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta().length, 1);
  let m = aMeta()[0].interactive; assert.strictEqual(m.type, 'button'); assert.strictEqual(m.header.image.link, 'https://triggui.com/api/hoja?b=grit&p=0&c=1'); assert.strictEqual(m.body.text, ECO() + ' Aquí está tu libro.\n\n*¿Dónde lo abro?*'); assert.deepStrictEqual(botonesDe(aMeta()[0]), [['tp2|1|frase|grit', 'Al principio'], ['tp2|2|frase|grit', 'A la mitad'], ['tp2|4|frase|grit', 'Casi al final']]); assert.deepStrictEqual(alPuente().map((x) => x.tipo), ['puerta']);
  for (const [k, linea] of [[1, 'Frase cero.'], [2, 'Frase uno.'], [4, 'Frase tres.']]) { limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|' + k + '|frase|grit')); assert.strictEqual(aMeta().length, 1); m = aMeta()[0].interactive; assert.strictEqual(m.header.image.link, 'https://triggui.com/api/hoja?b=grit&p=' + k); assert.strictEqual(m.body.text, 'Te tocó esta página de *Grit*, de Autora.\n\nSi te acordaste de alguien, mándasela.'); assert.strictEqual(m.action.parameters.display_text, '📖 Abrir mi libro'); const u = new URL(m.action.parameters.url); assert.deepStrictEqual([u.origin + u.pathname, u.searchParams.get('libro'), u.searchParams.get('hoja'), u.searchParams.get('de'), u.searchParams.get('lang')], ['https://app.triggui.com/', 'grit', String(k), 'whatsapp', 'es']);
    const p = alPuente(); assert.strictEqual(p.length, 1); assert.deepStrictEqual([p[0].tipo, p[0].tel, p[0].wamid, p[0].hoja, p[0].slug], ['hoja', '5215511111111', 'wamid.T2', String(k), 'grit']); assert.ok(/^wamid\.IN/.test(p[0].toque));
    limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = { ok: true, vez: 1 }; metaNo = (x) => !!(x.interactive && x.interactive.header); await post(deChat('tp2|' + k + '|frase|grit')); const sin = aMeta().slice(-1)[0].interactive; assert.ok(!sin.header && sin.body.text.startsWith(linea + '\n\nTe tocó esta página'), 'sin imagen, la línea va escrita'); }
});
await prueba('abre tu libro: el mismo lugar dos veces, nada; con el mes en su tope, nada; si la hoja no contesta, su página sale igual', async () => {
  for (const [resp, cuantos] of [[{ ok: true, repetido: true, vez: 1 }, 0], [{ ok: true, tope: true }, 0], [{ ok: false, error: 'tipo' }, 1], ['html', 1]]) { limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = resp; await post(deChat('tp2|2|frase|grit')); assert.strictEqual(aMeta().length, cuantos, JSON.stringify(resp)); }
  limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteLento = true; await post(deChat('tp2|2|frase|grit')); assert.strictEqual(aMeta().length, 1); limpiar(); puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|2|frase|ya-no-esta')); assert.strictEqual(aMeta().length, 0);
});
await prueba('abre tu libro: si Meta no acepta el libro cerrado, los mismos botones sin imagen; si tampoco, su libro como siempre; en el cuarto lunes, su libro y su Espiral', async () => {
  const pon = () => { limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = { ok: true, vez: 1 }; }; pon(); metaNo = (x) => !!(x.interactive && x.interactive.type === 'button' && x.interactive.header); await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.deepStrictEqual([aMeta().length, aMeta()[1].interactive.type, !!aMeta()[1].interactive.header], [2, 'button', false]);
  pon(); metaNo = (x) => !!(x.interactive && x.interactive.type === 'button'); await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta().slice(-1)[0].interactive.type, 'cta_url'); pon(); await post(boton(PUERTA(3, 'clima', 'frase', 'grit', 4))); assert.deepStrictEqual(aMeta().map((x) => x.interactive.type), ['cta_url'], 'el cuarto lunes');
  pon(); catalogoPuertas = [LIBRO_P('grit', 'Grit')]; await post(boton(PUERTA(3, 'clima', 'frase', 'grit'))); assert.strictEqual(aMeta()[0].interactive.type, 'cta_url', 'un libro sin sus cuatro páginas, como siempre');
});
await prueba('abre tu libro: el regalo de la semana va en la página: la melodía con su botón, el reto de papel', async () => {
  const b = SE_ABRE(LIBRO_P('grit', 'Grit')); let [m] = await wa.armarHoja({ hoja: 2, regalo: 'melodia', slug: 'grit', en: false, kids: false }, b); assert.ok(/\n\n🎧 Y así suena: \*[^*]+\*/.test(m.interactive.body.text)); assert.deepStrictEqual(m.interactive.action.parameters, { display_text: '🎧 Oír mi libro', url: 'https://app.triggui.com/t/grit/pieza/?w=s&utm_content=puerta' });
  [m] = await wa.armarHoja({ hoja: 2, regalo: 'reto', slug: 'grit', en: false, kids: false }, b); assert.ok(/uno de papel: toma el que tengas más cerca, ábrelo donde caiga y lee una línea\.$/.test(m.interactive.body.text)); [m] = await wa.armarHoja({ hoja: 2, regalo: 'melodia', slug: 'grit', en: false, kids: false }, { ...b, _musica: { candidatos: [] } }); assert.strictEqual(m.interactive.action.parameters.display_text, '📖 Abrir mi libro', 'sin melodía, su libro');
});
await prueba('abre tu libro: una palabra que pesa no sale sin avisar; ese lugar abre la página de junto', async () => {
  const l = (palabras, en) => wa.lugares(SE_ABRE(LIBRO_P('l', 'L'), palabras), en).map((x) => x[0]); assert.deepStrictEqual(l(['calma', 'valor', 'pausa', 'luz']), [1, 2, 4]); assert.deepStrictEqual(l(['soledad', 'valor', 'pausa', 'luz']), [2, 3, 4]); assert.deepStrictEqual(l(['soledad', 'valor', 'pausa', 'luz'], true), [2, 3, 4]); assert.deepStrictEqual(l(['calma', 'sufrimiento', 'culpa', 'luz']), [1, 4]); assert.deepStrictEqual(l(['calma', 'valor', 'pausa', 'culpa']), [1, 2, 3]); assert.deepStrictEqual(l(['soledad', 'sufrimiento', 'culpa', 'luz']), [4]);
  assert.deepStrictEqual(wa.armarCerrado({ animo: 1, puerta: 'clima', regalo: 'frase' }, SE_ABRE(LIBRO_P('l', 'L'), ['soledad', 'sufrimiento', 'culpa', 'luz']), PUERTAS), [], 'con un solo lugar, no se pregunta');
});
if (PUERTAS.kids) await prueba('abre tu libro: adultos y Kids, en español y en inglés; por la hora contesta distinto; todo cabe en lo que pide Meta y se entiende de regreso', async () => {
  const h = PUERTAS.puertas['como-llegas']; assert.deepStrictEqual([8, 15, 22, 3].map((x) => wa.ecoDe(h, 1, A_LAS(x))), [h.ecos[0], h.horas.t[0], h.horas.n[0], h.horas.n[0]]); assert.strictEqual(wa.ecoDe({ ecos: ['a', 'b', 'c'] }, 2), 'b'); assert.strictEqual(wa.ecoDe({}, 2), '');
  for (const kids of [false, true]) for (const en of [false, true]) for (const k of Object.keys(PUERTAS.puertas)) for (const animo of [1, 2, 3]) for (const regalo of ['frase', 'melodia', 'reto']) for (const x of [8, 15, 22]) {
    const b = SE_ABRE(CUENTO('un-libro-con-el-nombre-mas-largo-que-hay-en-todo-el-catalogo-de-triggui-hasta-hoy-dia', 'T'.repeat(120), 'T'.repeat(120))), [a, z] = wa.armarCerrado({ animo, puerta: k, regalo, en, kids }, b, PUERTAS, A_LAS(x)), bs = botonesDe(a), de = kids ? (en ? PUERTAS.puertas[k].kids.en : PUERTAS.puertas[k].kids) : en ? PUERTAS.puertas[k].en : PUERTAS.puertas[k]; assert.ok(a.interactive.body.text.startsWith(wa.ecoDe(de, animo, A_LAS(x)) + ' ') && a.interactive.body.text.length < 300 && !z.interactive.header); assert.strictEqual(bs.length, 3);
    for (const [id, t] of bs) { assert.ok(id.length <= 256 && [...t].length <= 20, t); const p = wa.leerLugar(id); assert.deepStrictEqual([p.regalo, p.slug, p.en, p.kids], [regalo, b._slug, en, kids]); assert.strictEqual(wa.leerPuerta(id), null); if (x === 8 && animo === 1 && k === 'clima') for (const f of await wa.armarHoja(p, b)) { const c = f.text ? f.text.body : f.interactive.body.text, u = f.text ? '' : f.interactive.action.parameters.display_text; assert.ok([...u].length <= 20 && c.length <= 1024 && (!en || !/[¿¡áéíóúñ]/i.test(c.replace(/Cuentista|T{5,}/g, ''))), c + u); if (f.interactive && regalo !== 'melodia') assert.ok(f.interactive.action.parameters.url.startsWith('https://app.triggui.com/' + (kids ? 'kids/' : '') + '?libro=')); } }
  }
  for (const c of ['tp2|0|frase|grit', 'tp2|5|frase|grit', 'tp2|1|otro|grit', 'tp2|1|frase|../x', 'tp2|1|frase|Grit', 'tp2|1|frase|grit|fr', 'tp2|1|frase|grit|k|en', 'tp2|1|frase', 'xtp2|1|frase|grit']) assert.strictEqual(wa.leerLugar(c), null, c);
});

await prueba('las puertas: una carga que no es nuestra no hace nada', async () => {
  for (const c of ['tp1|4|clima|frase|grit|1', 'tp1|1|../x|frase|grit|1', 'tp1|1|clima|otro|grit|1', 'tp1|1|clima|frase|Grit|1', 'tp1|1|clima|frase|grit|5', 'tp1|1|clima|frase|grit', 'tp2|1|clima|frase|grit|1', 'tp1|1|clima|frase|grit|1|fr', 'tp1|1|clima|frase|grit|1|en|1', 'tp1|1|clima|frase|grit|1|k|en', 'tp1|1|clima|frase|grit|1|kids', 'tp1|1|clima|frase|grit|1|k|k']) { limpiar(); await post(boton(c)); assert.strictEqual(llamadas.length, 0, c); }
});

await prueba('el tope: «Quiero mi libro» se contesta tres veces al día por persona, y nada cuando el mes llegó a 900', async () => {
  for (let i = 0; i < 5; i++) await post(texto('Quiero mi libro')); assert.strictEqual(aMeta().length, 6, 'tres respuestas de dos mensajes');
  await post(texto('Quiero mi libro', undefined, '5215522222222')); assert.strictEqual(aMeta().length, 8, 'otra persona, sí');
  limpiar(); puenteResp = { ok: true, tope: true }; await post(texto('Quiero mi libro')); assert.strictEqual(aMeta().length, 2); await post(texto('Quiero mi libro', undefined, '5215533333333')); assert.strictEqual(aMeta().length, 2, 'desde el tope, nada');
  await post(texto('BAJA')); assert.strictEqual(aMeta().length, 3, 'la baja se atiende siempre');
});

const APP_DIR = process.env.TRIGGUI_APP || path.join(AQUI, '..', '..', 'triggui-app');   // las dos carpetas, una junto a la otra
const AS = path.join(APP_DIR, 'apps-script', 'Triggui WhatsApp.js');
const PU = path.join(APP_DIR, 'apps-script', 'Triggui Puertas.js');   // C1030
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
    if (/function puHoja_/.test(fs.readFileSync(PU, 'utf8'))) { limpiar(); catalogoPuertas = [SE_ABRE(LIBRO_P('grit', 'Grit'))]; puenteResp = { ok: true, vez: 1 }; await post(deChat('tp2|4|frase|grit')); const [lugar] = alPuente(); assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(lugar))), { ok: true, vez: 1 }); assert.strictEqual(ctx.waPuente_(lugar).repetido, true); }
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
      assert.ok(wa.textoPerfil(r).includes('El de esta semana: *Cuento*'), 'lo que regresa el Apps Script es lo que /api/wa pone en la confirmación');
      assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(enviado))), Object.assign({}, r, { repetido: true }), 'Meta repite: la misma respuesta, sin volver a escribir');
    });
  }
} else {
  console.log('  · (sin la comparación con el Apps Script: no encontré ' + AS + ')');
}

if (fs.existsSync(PU) && fs.existsSync(AS)) {
  if (/function puLugares_/.test(fs.readFileSync(PU, 'utf8'))) await prueba('abre tu libro: el robot y el correo abren cada libro en los mismos lugares, con los dos catálogos de hoy y en los dos idiomas', async () => {
    const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync(PU, 'utf8'), ctx); let vistos = 0, menos = [];
    for (const [f, kids] of [['catalogo.json', false], ['catalogo-kids.json', true]]) for (const b of JSON.parse(fs.readFileSync(path.join(path.dirname(RUTA_PUERTAS), f), 'utf8')).libros) for (const en of [false, true]) {
      const suyo = JSON.parse(JSON.stringify(ctx.puLugares_(b, en))), mio = suyo.length ? wa.lugares(b, en) : []; if (!suyo.length) { if (b._slug) menos.push(b._slug + (en ? ' en' : '')); assert.deepStrictEqual(wa.armarCerrado({ animo: 1, puerta: 'clima', regalo: 'frase', en, kids }, b, PUERTAS), []); continue; }
      assert.deepStrictEqual(suyo, mio, b._slug); assert.ok(suyo.length >= 2, b._slug + ' tiene un solo lugar'); assert.strictEqual(new Set(suyo.map((x) => x[0])).size, suyo.length); assert.strictEqual(wa.armarCerrado({ animo: 1, puerta: 'clima', regalo: 'frase', en, kids }, b, PUERTAS).length, 2); vistos++; }
    assert.ok(vistos > 250, 'libros vistos: ' + vistos); if (menos.length) console.log('    · sin libro cerrado: ' + menos.join(', '));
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

console.log((process.exitCode ? 'FALLÓ' : 'Todo en verde') + ': ' + pasadas + ' pruebas pasadas.');
