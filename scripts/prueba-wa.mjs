#!/usr/bin/env node
// Pruebas de /api/wa (el WhatsApp de los lunes) sin red: Meta, GitHub y el Apps Script son dobles.
// Correr: node scripts/prueba-wa.mjs   ·   con TRIGGUI_APP=<ruta de triggui-app> compara también con el Apps Script.
import assert from 'assert';
import { createHmac } from 'crypto';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ENV = {
  WA_VERIFY_TOKEN: 'v'.repeat(40), WA_APP_SECRET: 's'.repeat(32), WA_TOKEN: 'TOKEN-DE-PRUEBA', WA_NUMERO_ID: '123',
  WA_PUENTE_URL: 'https://script.google.com/macros/s/ABC_def-1/exec', WA_PUENTE_CLAVE: 'p'.repeat(40)
};
Object.assign(process.env, ENV);
const wa = await import(path.join(AQUI, '..', 'api', 'wa.js'));
const errores = [];
console.error = (x) => errores.push(String(x));

const LIBRO_A = {
  _slug: 'libro-de-prueba', titulo: 'Libro de prueba', _edicion_numero: 112,
  frases: ['🗺 Primera frase.', '🌓 Segunda\nfrase.', '✋ Tercera.'], frases_en: ['First phrase.', 'Second phrase.'], tarjeta_en: { titulo: 'x' },
  _musica: { candidatos: [{ cancion: 'C1', artista: 'A1', pie: 'Pie 1', preview: 'https://x/1' },
    { cancion: 'C2', artista: 'A2', pie: 'Pie 2', preview: 'https://x/2' }, { cancion: 'C3', artista: 'A3', pie: '', preview: null }] },
  _video: { candidatos: [{ id: 'vid1', titulo: 'V1' }, { id: 'vid2', titulo: 'V2' }] }
};
const LIBRO_K = { _slug: 'cuento-de-prueba', titulo: 'Cuento', frases: ['K1', 'K2'],
  _musica: { candidatos: [{ cancion: 'KC', artista: 'KA', pie: 'KP', preview: 'https://k' }] }, _video: { candidatos: [] } };

let llamadas, hayPaginas, faltan, puenteResp, redCaida, catalogoA, puenteLento;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  llamadas.push({ url, o });
  if (redCaida && o.method === 'HEAD') throw new Error('red');
  if (url.endsWith('contenido_manual.json')) return json({ libros: catalogoA });
  if (url.endsWith('contenido_kids.json')) return json({ libros: [LIBRO_K] });
  if (o.method === 'HEAD') return new Response(null, { status: (hayPaginas && !faltan.has(url)) ? 200 : 404 });
  if (url.startsWith('https://graph.facebook.com/')) return json({ messages: [{ id: 'wamid.R' }] });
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
const aMeta = () => llamadas.filter((l) => l.url.startsWith('https://graph.facebook.com/')).map((l) => JSON.parse(l.o.body));
const alPuente = () => llamadas.filter((l) => l.url === ENV.WA_PUENTE_URL).map((l) => Object.fromEntries(new URLSearchParams(l.o.body.toString())));
function limpiar() {
  llamadas = []; hayPaginas = true; faltan = new Set(); puenteResp = { ok: true }; redCaida = false; puenteLento = false;
  catalogoA = [LIBRO_A]; errores.length = 0; wa.limpiarCache(); wa.olvidarAtendidos();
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

await prueba('«La tarjeta»: la imagen de la tarjeta con la siguiente frase de pie, y el botón anotado', async () => {
  assert.strictEqual((await post(boton('tg1|tarjeta|a|libro-de-prueba|es|1|0'))).status, 200);
  assert.deepStrictEqual(aMeta(), [{ messaging_product: 'whatsapp', recipient_type: 'individual', to: '5215511111111', type: 'image',
    image: { link: 'https://app.triggui.com/t/libro-de-prueba/tarjeta.png', caption: '🌓 Segunda frase.' } }]);
  const p = alPuente()[0];
  assert.deepStrictEqual([p.action, p.clave, p.tipo, p.tel, p.wamid, p.accion, p.slug],
    ['wa_puente', ENV.WA_PUENTE_CLAVE, 'boton', '5215511111111', 'wamid.T1', 'tarjeta', 'libro-de-prueba']);
  const meta = llamadas.find((l) => l.url.startsWith('https://graph.facebook.com/'));
  assert.strictEqual(meta.url, 'https://graph.facebook.com/v26.0/123/messages');
  assert.strictEqual(meta.o.headers.Authorization, 'Bearer TOKEN-DE-PRUEBA');
});

await prueba('la pieza sale aunque la hoja no conteste', async () => {
  puenteLento = true;
  assert.strictEqual((await post(boton('tg1|video|a|libro-de-prueba|es|0|0'))).status, 200);
  assert.strictEqual(aMeta().length, 1);
});

await prueba('«La melodía»: el mismo texto de la sala, con su página exacta y su vista previa', async () => {
  await post(boton('tg1|melodia|a|libro-de-prueba|es|1|0'));
  assert.deepStrictEqual(aMeta()[0].text, { preview_url: true,
    body: 'Pie 2\n\n🎧 C2 — A2\nhttps://app.triggui.com/t/libro-de-prueba/pieza/1/?w=s&utm_content=lunes' });
  assert.ok(llamadas.some((l) => l.o.method === 'HEAD' && l.url === 'https://app.triggui.com/t/libro-de-prueba/pieza/1/'), 'mira la página que manda');
  limpiar(); faltan = new Set(['https://app.triggui.com/t/libro-de-prueba/pieza/1/']);
  await post(boton('tg1|melodia|a|libro-de-prueba|es|1|0'));
  assert.strictEqual(aMeta()[0].text.body, 'Pie 2\n\n🎧 C2 — A2\nhttps://app.triggui.com/t/libro-de-prueba/?w=s&utm_content=lunes&p=1&m=1');
  limpiar(); hayPaginas = false;
  await post(boton('tg1|melodia|a|libro-de-prueba|en|0|0'));
  assert.strictEqual(aMeta()[0].text.body, '🎧 C1 — A1\nhttps://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=lunes&p=1&m=0');
  limpiar(); redCaida = true;
  await post(boton('tg1|melodia|a|libro-de-prueba|es|0|0'));
  assert.ok(aMeta()[0].text.body.endsWith('/t/libro-de-prueba/pieza/?w=s&utm_content=lunes'), 'si la red falla, usa la página, como la sala');
});

await prueba('«El video»: su página exacta dentro de Triggui; YouTube solo si esa página no existe', async () => {
  await post(boton('tg1|video|a|libro-de-prueba|es|0|1'));
  assert.deepStrictEqual(aMeta()[0].text, { preview_url: true, body: 'https://app.triggui.com/t/libro-de-prueba/video/1/?w=s&utm_content=lunes' });
  limpiar(); faltan = new Set(['https://app.triggui.com/t/libro-de-prueba/video/1/']);
  await post(boton('tg1|video|a|libro-de-prueba|es|0|1'));
  assert.strictEqual(aMeta()[0].text.body, 'https://youtu.be/vid2');
  limpiar();
  await post(boton('tg1|video|a|libro-de-prueba|es|0|0'));
  assert.strictEqual(aMeta()[0].text.body, 'https://app.triggui.com/t/libro-de-prueba/video/?w=s&utm_content=lunes');
});

await prueba('sin la pieza pedida lo dice; sin el libro no contesta; un libro recién publicado se encuentra', async () => {
  await post(boton('tg1|melodia|a|libro-de-prueba|es|5|0'));
  assert.strictEqual(aMeta()[0].text.body, 'Esta edición no trae melodía.');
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
  limpiar();
  await post(boton('tg1|video|k|cuento-de-prueba|es|0|0'));
  assert.strictEqual(llamadas.length, 0);
});

await prueba('cargas que no son nuestras no hacen nada', async () => {
  for (const malo of ['', 'Unsubscribe', 'tg2|tarjeta|a|libro-de-prueba|es|0|0', 'tg1|borrar|a|libro-de-prueba|es|0|0',
    'tg1|tarjeta|x|libro-de-prueba|es|0|0', 'tg1|tarjeta|a|../../etc|es|0|0', 'tg1|tarjeta|a|libro-de-prueba|fr|0|0',
    'tg1|tarjeta|a|libro-de-prueba|es|10|0', 'tg1|tarjeta|a|libro-de-prueba|es|0|0|extra']) {
    await post(boton(malo));
  }
  assert.strictEqual(llamadas.length, 0);
});

await prueba('el mismo aviso dos veces no manda la pieza dos veces', async () => {
  const c = boton('tg1|tarjeta|a|libro-de-prueba|es|0|0', 'wamid.REPETIDO');
  await post(c); await post(c);
  assert.strictEqual(aMeta().length, 1);
});

await prueba('«BAJA» y «STOP»: la baja en la hoja y su confirmación', async () => {
  assert.strictEqual((await post(texto('BAJA'))).status, 200);
  assert.deepStrictEqual([alPuente()[0].tipo, alPuente()[0].tel], ['baja', '5215511111111']);
  assert.strictEqual(aMeta()[0].text.body, 'Listo, ya no te llegará el libro de los lunes. Gracias por leer con Triggui 💛 Cuando se te antoje otro libro, te espera en la app: https://app.triggui.com');
  limpiar();
  await post(texto(' Stop! '));
  assert.strictEqual(aMeta()[0].text.body, "Done, you won't get the Monday book anymore. Thanks for reading with Triggui 💛 Whenever you feel like another book, it's waiting for you in the app: https://app.triggui.com");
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

await prueba('una baja que la hoja no puede marcar (número que no está) no se repite ni se confirma', async () => {
  puenteResp = { ok: false, error: 'sin_fila' };
  assert.strictEqual((await post(texto('baja.'))).status, 200);
  assert.strictEqual(alPuente().length, 1);
  assert.strictEqual(aMeta().length, 0);
  assert.ok(errores.some((e) => /sin_fila/.test(e)));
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
  assert.deepStrictEqual(aMeta()[0].text, { preview_url: true, body: 'Listo, ya estás en Triggui Kids: desde ahora tus libros son de Kids.' +
    '\n\nEl libro de esta semana: *Cuento*\n' + LIGA_K + '\n\nPara volver, escribe «adultos».' });
  limpiar();
  puenteResp = { ok: true, filas: 1, perfil: 'adultos', lang: 'en', titulo: 'Test book', liga: 'https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil' };
  await post(texto(' adults. '));
  assert.strictEqual(alPuente()[0].perfil, 'adultos');
  assert.strictEqual(aMeta()[0].text.body, "Done, you are back on Triggui for adults.\n\nThis week's book: *Test book*\n" +
    'https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil\n\nFor Triggui Kids, reply "kids".');
  limpiar();
  puenteResp = { ok: true, filas: 1, perfil: 'kids', lang: 'es', titulo: '', liga: '' };
  await post(texto('niños'));
  assert.deepStrictEqual(aMeta()[0].text, { preview_url: false, body: 'Listo, ya estás en Triggui Kids: desde ahora tus libros son de Kids.\n\nPara volver, escribe «adultos».' });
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
  assert.ok(aMeta()[0].text.body.includes(LIGA_K));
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
  '¿Uno cada semana? Pruébalo gratis por correo: https://triggui.com/?utm_source=whatsapp&utm_medium=quiero#form\n' +
  'Para niños: https://triggui.com/kids/?utm_source=whatsapp&utm_medium=quiero';

await prueba('C849, «Quiero mi libro»: primero la tarjeta del primer libro del correo, luego el texto; la hoja no se toca', async () => {
  catalogoA = [LIBRO_S, LIBRO_A];
  assert.strictEqual((await post(texto('Quiero mi libro'))).status, 200);
  assert.deepStrictEqual(aMeta(), [
    { messaging_product: 'whatsapp', recipient_type: 'individual', to: '5215511111111', type: 'image',
      image: { link: RUTA_S + 'tarjeta.png', caption: '🌓 Segunda frase.' } },
    { messaging_product: 'whatsapp', recipient_type: 'individual', to: '5215511111111', type: 'text', text: { preview_url: true, body: TEXTO_ES } }]);
  assert.strictEqual(alPuente().length, 0, 'sin puente: no toca la hoja');
  assert.ok(llamadas.some((l) => l.o.method === 'HEAD' && l.url === RUTA_S + 'pieza/'), 'mira la página de la melodía');
  assert.ok(llamadas.some((l) => l.o.method === 'HEAD' && l.url === RUTA_S + 'video/'), 'mira la página del video');
});

await prueba('C849, las frases que la piden y las que no', async () => {
  const si = ['Quiero mi libro', 'quiero mi libro 📚', 'Hola, quiero mi libro!', 'QUIERO MI LIBRO DE LA SEMANA', 'Quiero un libro porfa',
    '¡Hola! Quiero que el libro me encuentre', 'quiero que el libro me encuentre.'];
  const no = ['quiero mi libro de cocina', 'no quiero mi libro', 'hola', 'libro', '¿cuánto cuesta?', 'quiero mi libro y mi factura'];
  for (const f of si) assert.strictEqual(wa.pideSuLibro(f), 'es', f);
  for (const f of no) assert.strictEqual(wa.pideSuLibro(f), '', f);
  assert.strictEqual(wa.pideSuLibro('I want my book'), 'en');
  assert.strictEqual(wa.pideSuLibro('Hi, I want a book of the week please'), 'en');
  await post(texto('¿cuánto cuesta?'));
  assert.strictEqual(aMeta().length, 0, 'una frase distinta le llega a Badir');
});

await prueba('C849, en inglés: la tarjeta en inglés con su frase y el texto con las ligas en inglés', async () => {
  catalogoA = [LIBRO_S];
  await post(texto('I want my book'));
  assert.deepStrictEqual(aMeta()[0].image, { link: RUTA_S + 'tarjeta_en.png', caption: 'Second phrase.' });
  assert.strictEqual(aMeta()[1].text.body, '📚 This week\'s book: *The week*, by Ana Autora.\n' +
    'The card: ' + RUTA_S + 'en/?w=s&utm_content=quiero\n' +
    'The melody: ' + RUTA_S + 'pieza/?w=s&utm_content=quiero\n' +
    'The video: ' + RUTA_S + 'video/?w=s&utm_content=quiero\n\n' +
    'Want one every week? Try it free by email: https://triggui.com/en/?utm_source=whatsapp&utm_medium=quiero#form\n' +
    'For kids: https://triggui.com/en/kids/?utm_source=whatsapp&utm_medium=quiero');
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

const APP_DIR = process.env.TRIGGUI_APP || path.join(AQUI, '..', '..', 'triggui-app');   // las dos carpetas, una junto a la otra
const AS = path.join(APP_DIR, 'apps-script', 'Triggui WhatsApp.js');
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
    const hoja = (filas) => ({ filas, getDataRange: () => ({ getValues: () => filas.map((f) => f.slice()) }),
      getRange: (r, c) => ({ setValue: (v) => { filas[r - 1][c - 1] = v; }, getValue: () => filas[r - 1][c - 1] }),
      appendRow: (f) => filas.push(f.slice()), setFrozenRows: () => {} });
    const enc = new Array(17).fill(''); enc[16] = 'WhatsApp';
    const persona = new Array(17).fill(''); persona[3] = '5215511111111'; persona[16] = 'sí';
    const hojas = { Principal: hoja([enc, persona]) };
    const correos = [];
    const cache = {};
    const ctx = vm.createContext({
      SHEET_NAME: 'Principal',
      PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === 'WA_PUENTE_CLAVE' ? ENV.WA_PUENTE_CLAVE : null) }) },
      SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => hojas[n] || null,
        insertSheet: (n) => (hojas[n] = hoja([])) }) },
      Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'UTC' },
      CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
      MailApp: { sendEmail: (to, asunto, texto) => correos.push({ asunto, texto }) }, Logger: { log: () => {} }, DIAG_EMAIL: 'diag@ejemplo.com'
    });
    vm.runInContext(fs.readFileSync(AS, 'utf8'), ctx);
    const res = enviados.map((p) => JSON.parse(JSON.stringify(ctx.waPuente_(p))));
    assert.ok(res.every((r) => r.ok === true && !r.repetido), JSON.stringify(res));
    const plantillaOtraVez = JSON.parse(JSON.stringify(ctx.waPuente_(enviados[5])));
    assert.deepStrictEqual(plantillaOtraVez, { ok: true, repetido: true }, 'Meta repite el aviso en otra instancia: el Apps Script no manda otro correo');
    assert.ok(/^baja \d{4}-\d{2}-\d{2} \(dejó de recibir marketing\)$/.test(hojas.Principal.filas[1][16]), hojas.Principal.filas[1][16]);
    assert.deepStrictEqual(hojas['WA eventos'].filas.slice(1).map((f) => [f[1], f[4]]),
      [['boton', 'tarjeta'], ['baja', 'BAJA'], ['estado', 'delivered'], ['preferencia', 'stop'], ['preferencia', 'resume'], ['plantilla', 'PAUSED']]);
    assert.strictEqual(correos.length, 1);
    assert.strictEqual(correos[0].asunto, 'Triggui WhatsApp: la plantilla triggui_lunes (es_MX), pausada por Meta');
  });
  // C477: el perfil y sus funciones viven en el cartero; se toma su bloque real, como en las pruebas del Apps Script.
  const CARTERO = path.join(APP_DIR, 'apps-script', 'Triggui Correos Semanales.js');
  const BLOQUE_PERFIL = fs.existsSync(CARTERO) ? (fs.readFileSync(CARTERO, 'utf8').match(/\/\* 👧 C477: el perfil de cada persona[\s\S]*?\nfunction colPerfil_\(sheet, crear\) \{[\s\S]*?\n\}\n/) || [''])[0] : '';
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
      assert.ok(wa.textoPerfil(r).includes('*Cuento*\n' + LIGA_K), 'lo que regresa el Apps Script es lo que /api/wa pone en la confirmación');
      assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.waPuente_(enviado))), Object.assign({}, r, { repetido: true }), 'Meta repite: la misma respuesta, sin volver a escribir');
    });
  }
} else {
  console.log('  · (sin la comparación con el Apps Script: no encontré ' + AS + ')');
}

console.log((process.exitCode ? 'FALLÓ' : 'Todo en verde') + ': ' + pasadas + ' pruebas pasadas.');
