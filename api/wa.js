// ═══════════════════════════════════════════════════════════
// 💬 /api/wa · las respuestas del WhatsApp de Triggui
// ═══════════════════════════════════════════════════════════
// Meta avisa aquí cuando alguien toca un botón, cuando escribe y cuando un mensaje se
// entrega, se lee o falla. Lo que hace (rehecho el 22 de diciembre de 2026, encargo de
// Badir de las 7:23: que dé ganas de tocar y que nunca sea lo mismo):
//   1. Un botón de la plantilla del lunes (tarjeta, melodía o video): manda esa pieza y,
//      después, otro mensaje con una frase nueva del libro y los botones de lo que falta
//      por ver, y «Quiero el libro», que lleva a la tienda. Van dentro de la conversación
//      que abrió el toque: sin plantilla. Las palabras de los botones cambian con el libro.
//   2. AJUSTES (o SETTINGS): cómo está la persona y los botones que le sirven: pasar a Kids
//      o a adultos, un mes de pausa o ya no recibirlos.
//   3. «BAJA» o «STOP», escrita o con el botón: marca la baja en la hoja por el puente del
//      Apps Script en ese momento, sin preguntar «¿estás seguro?», y la confirmación trae
//      «Fue sin querer», que la regresa a como estaba. Si no se pudo por una falla
//      pasajera, contesta 500 para que Meta repita el aviso más tarde.
//   4. Entregado, leído, fallido y cada botón: los anota en la hoja para el resumen.
//   5. user_preferences (C485): quien deja de aceptar el marketing desde el menú de
//      WhatsApp queda de baja en la hoja; si lo vuelve a aceptar, solo se anota.
//   6. message_template_status_update (C485): si Meta pausa, desactiva, marca o rechaza
//      una plantilla nuestra (triggui_…), el Apps Script le escribe a Badir.
//   7. «kids» o «adultos» (esa palabra o su botón, C477): cambia su perfil en la hoja por el
//      puente (solo con PERFIL_ACTIVO en el Apps Script) y se lo confirma con su libro de
//      esta semana.
//   8. «Quiero mi libro» (C849, opción A, go de Badir del 13 de diciembre de 2026): le manda al
//      instante el libro de esta semana, cerrado, y le pregunta dónde abrirlo, como los lunes (C1068,
//      27 de diciembre de 2026); al tocar, su página y botones para seguir, uno de ellos con el
//      de niños, y la liga de probar gratis. También «¡Hola! Quiero que el libro me encuentre»,
//      el mensaje ya escrito del botón de triggui.com. No toca la hoja ni anota a quien escribe:
//      el permiso de WhatsApp se da en el formulario, como siempre. Si el catálogo no se lee, no
//      contesta y le llega a Badir.
//   9. Las puertas del lunes (C1030, 25 de diciembre de 2026): el toque de la pregunta de la semana. Un toque, un libro, y
//      ahí termina: no es una plática y no la contesta ninguna inteligencia artificial. Al segundo toque se le recuerda cuál
//      le tocó; al tercero, nada. En su cuarto lunes, además, su Espiral. Las palabras viven en app.triggui.com/puertas.json.
//      Adultos y Kids, en español y en inglés: a la familia se le contesta con un cuento y se le habla de ustedes.
//      Desde el 27 de diciembre de 2026 (C1059, go de Badir de las 14:18: «con la nueva dinámica»), ese libro llega cerrado, con el canto pintado, y
//      pregunta dónde abrirlo: al principio, a la mitad o casi al final. El segundo toque lo abre ahí: su página, y un botón que la abre en la app, donde
//      se manda, se consigue el libro o se abre en otra parte. En su cuarto lunes, el de la Espiral, contesta como antes: su libro y su camino.
//  10. El tope: «Quiero mi libro» se contesta hasta tres veces al día por persona, y el Apps Script cuenta las respuestas del
//      mes (sin decir de quién): a las 900 el robot se calla hasta el día 1, para no pasar de las 1,000 que regala Meta.
//  11. La foto de un libro (C1060, go de Badir del 27 de diciembre de 2026, 14:18): Badir manda la foto o la captura de un libro que vio, y
//      desde aquí entra a la lista de los que van a salir (api/_foto.js). Solo él: de cualquier otra persona, la foto le llega a su app.
// Lo demás que escriban le llega a Badir en su app de WhatsApp Business: aquí no se contesta.
//
// Reglas (viven aquí, en el mecanismo):
//   1. Puerta cerrada por defecto: si falta una variable o una clave mide menos de
//      32 caracteres, responde 503 y no hace nada.
//   2. Cada aviso trae la firma de Meta (X-Hub-Signature-256): se comprueba sobre los
//      bytes tal cual llegaron, en tiempo constante. Sin firma válida, 401.
//   3. Solo se atiende el número de WA_NUMERO_ID; lo demás se ignora. Los avisos de
//      plantillas no traen número: se atienden solo las que se llaman triggui_….
//   4. La carga de cada botón la arma el Apps Script al mandar (tg1) o este archivo al
//      contestar (tg2 y tga); aquí se valida campo por campo antes de usarla.
//   5. Lo que no se pudo anotar por una falla pasajera se le devuelve a Meta con 500,
//      para que repita el aviso (lección 559 del Cerebro).
//
// Variables en Vercel: WA_VERIFY_TOKEN · WA_APP_SECRET · WA_TOKEN · WA_NUMERO_ID ·
//   WA_PUENTE_URL (la dirección /exec del Apps Script) · WA_PUENTE_CLAVE · (opcional) WA_VERSION
// ═══════════════════════════════════════════════════════════

import { createHmac, timingSafeEqual } from 'crypto';
import { traeLibro, bajaFoto, contestaFoto, leerCargaDeFoto, contestaToque } from './_foto.js';

export const config = { maxDuration: 60 };   // leer una foto y preguntar en las tiendas toma de 5 a 15 segundos

const LARGO_MINIMO = 32;
const APP = 'https://app.triggui.com/';
const RAW = 'https://raw.githubusercontent.com/badirnakid/triggui-content/main/';
const MARCA = '?w=s&utm_content=';   // la página la vuelve utm_source=whatsapp · utm_medium=sala
const DE = { l: 'lunes', q: 'quiero' };   // de dónde viene la conversación: el envío de la semana o «Quiero mi libro»
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();
const espera = (ms) => new Promise((r) => setTimeout(r, Number(process.env.WA_ESPERA_MS || ms)));

const env = (k) => String(process.env[k] || '').trim();
const version = () => (/^v\d{2}\.\d$/.test(env('WA_VERSION')) ? env('WA_VERSION') : 'v26.0');

function respuesta(texto, status) {
  return new Response(texto, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export function iguales(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function firmaValida(bytes, cabecera, secreto) {
  const m = /^sha256=([0-9a-f]{64})$/i.exec(String(cabecera || '').trim());
  if (!m || !secreto) return false;
  const esperada = createHmac('sha256', secreto).update(bytes).digest();
  const recibida = Buffer.from(m[1], 'hex');
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
}

export function listo() {
  return ['WA_APP_SECRET', 'WA_TOKEN', 'WA_NUMERO_ID'].every((k) => env(k)) &&
    /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env('WA_PUENTE_URL')) &&
    env('WA_PUENTE_CLAVE').length >= LARGO_MINIMO;
}

// Meta comprueba la dirección una vez, al configurarla: devuelve el reto si el token coincide.
export async function GET(request) {
  const esperado = env('WA_VERIFY_TOKEN');
  if (esperado.length < LARGO_MINIMO) return respuesta('Puerta cerrada.', 503);
  const q = new URL(request.url).searchParams;
  const reto = q.get('hub.challenge') || '';
  if (q.get('hub.mode') === 'subscribe' && iguales(q.get('hub.verify_token') || '', esperado) && /^[0-9A-Za-z_-]{1,200}$/.test(reto)) {
    return respuesta(reto, 200);
  }
  return respuesta('No.', 403);
}

export async function POST(request) {
  if (!listo()) return respuesta('Puerta cerrada.', 503);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!firmaValida(bytes, request.headers.get('x-hub-signature-256'), env('WA_APP_SECRET'))) return respuesta('Firma inválida.', 401);
  let datos;
  try { datos = JSON.parse(bytes.toString('utf8')); } catch { return respuesta('ok', 200); }
  const tareas = [];
  for (const entrada of (Array.isArray(datos && datos.entry) ? datos.entry : [])) {
    for (const cambio of (Array.isArray(entrada && entrada.changes) ? entrada.changes : [])) {
      const v = (cambio && cambio.value) || {};
      const nuestro = String((v.metadata || {}).phone_number_id || '') === env('WA_NUMERO_ID');
      if (cambio && cambio.field === 'messages' && nuestro) {
        for (const m of (Array.isArray(v.messages) ? v.messages : [])) tareas.push(atenderMensaje(m));
        for (const s of (Array.isArray(v.statuses) ? v.statuses : [])) tareas.push(anotarEstado(s));
      } else if (cambio && cambio.field === 'user_preferences' && nuestro) {
        for (const u of (Array.isArray(v.user_preferences) ? v.user_preferences : [])) tareas.push(anotarPreferencia(u));
      } else if (cambio && cambio.field === 'message_template_status_update') {
        tareas.push(anotarPlantilla(v, entrada && entrada.id, entrada && entrada.time));
      }
    }
  }
  const resultados = await Promise.allSettled(tareas);
  // Una baja, una preferencia o un aviso de plantilla que no se pudo anotar por una falla pasajera (candado, red,
  // Apps Script lento) no se pierde:
  // se contesta 500 para que Meta vuelva a mandar el aviso más tarde.
  if (resultados.some((r) => r.status === 'fulfilled' && r.value === REINTENTAR)) return respuesta('Reintentar.', 500);
  return respuesta('ok', 200);
}

const REINTENTAR = 'reintentar';
const atendidos = new Map();   // ids de mensajes ya atendidos en esta instancia (Meta puede repetir un aviso)
function yaAtendido(id) {
  const ahora = Date.now();
  for (const [k, t] of atendidos) if (ahora - t > CACHE_MS) atendidos.delete(k);
  return !!id && atendidos.has(id);
}
function marcarAtendido(id) { if (id) atendidos.set(id, Date.now()); }
export function olvidarAtendidos() { atendidos.clear(); }

export async function atenderMensaje(m) {
  const tel = String((m && m.from) || '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(tel)) return;
  const id = String(m.id || '');
  if (yaAtendido(id)) return;
  const carga = m.type === 'button' ? (m.button || {}).payload
    : (m.type === 'interactive' && (m.interactive || {}).type === 'button_reply') ? (m.interactive.button_reply || {}).id : '';
  const visto = carga ? leerCargaDeFoto(carga) : traeLibro(m);
  if (visto) return deFondo(() => atenderLibro(tel, id, visto, !!carga));
  if (carga) {
    const u = leerPuerta(carga);
    if (u) return contestarPuerta(tel, id, u, String((m.context || {}).id || ''));
    const h = leerLugar(carga);
    if (h) return abrirAhi(tel, id, h, String((m.context || {}).id || ''));
    const p = leerCarga(carga);
    if (p && p.de === 'q' && p.accion === 'tarjeta' && !p.vistas) return contestarElOtro(tel, id, p, String((m.context || {}).id || ''));
    if (p) return contestarPieza(tel, id, p, String((m.context || {}).id || ''));
    const a = leerAjuste(carga);
    if (a) return ajustar(tel, id, a);
    return;
  }
  if (m.type === 'text' && m.text) {
    const palabra = palabraDeBaja(m.text.body);
    if (palabra) return darDeBaja(tel, id, palabra);
    const ajustes = palabraDeAjustes(m.text.body);
    if (ajustes) return contestarAjustes(tel, id, ajustes);
    const perfil = palabraDePerfil(m.text.body);
    if (perfil) return cambiarPerfil(tel, id, perfil);
    const pide = pideSuLibro(m.text.body);
    if (pide && !pidioDeMas(tel)) return contestarSuLibro(tel, id, pide.lang, pide.kids);
  }
}

// ─────────────── la foto de un libro ───────────────

// A Meta se le contesta en ese momento y el trabajo sigue: si tarda, Meta repite el aviso. Es lo que hace waitUntil de @vercel/functions; donde no exista, se espera.
function deFondo(hacer) {
  const tarea = hacer().catch((e) => { console.error('wa: ' + String((e && e.message) || e).slice(0, 200)); });
  let de = null;
  try { const c = globalThis[Symbol.for('@vercel/request-context')]; de = c && c.get && c.get(); } catch { de = null; }
  if (de && typeof de.waitUntil === 'function') { de.waitUntil(tarea); return undefined; }
  return tarea;
}

// Quién dirige Triggui lo sabe el Apps Script (WA_PRUEBA_TEL). La respuesta se recuerda seis horas en esta instancia.
const directores = new Map();
export function olvidarDirectores() { directores.clear(); }
async function esDirector(tel) {
  const c = directores.get(tel);
  if (c && Date.now() - c.t < 216e5) return c.es;
  let r = await puente({ tipo: 'director', tel });
  if (!r.ok && !r.definitivo) r = await puente({ tipo: 'director', tel });
  if (!r.ok) return false;
  directores.set(tel, { t: Date.now(), es: (r.datos || {}).es === true });
  return directores.get(tel).es;
}

async function atenderLibro(tel, id, visto, toco) {
  if (!(await esDirector(tel))) return;   // de cualquier otra persona, la foto le llega a Badir en su app, como siempre
  if (yaAtendido(id)) return;
  marcarAtendido(id);
  const [mensajes] = await Promise.all([(async () => {
    try { return toco ? await contestaToque(visto) : await contestaFoto(visto.media ? await bajaFoto(visto.media, visto.mime, version()) : null, visto.nota); }
    catch (e) {
      console.error('wa: la foto de un libro: ' + String((e && e.message) || e).slice(0, 200));
      return [{ texto: toco ? 'No pude guardar la lista. Toca el botón otra vez en un momento.' : 'No pude leerla esta vez. Mándamela de nuevo en un momento.', botones: [] }];
    }
  })(), escribiendo(id)]);
  for (const x of mensajes) await mandar(tel, x.botones.length ? conBotones(x.texto, x.botones) : conTexto(x.texto, /https:/.test(x.texto)));
  await puente({ tipo: 'cuenta', n: mensajes.length });   // cuentan para las 1,000 respuestas del mes
}

// ─────────────── las piezas del libro ───────────────

// Un botón de pieza: la manda y, después, los botones de lo que falta. La pieza no espera a la hoja: sale en cuanto está lista.
async function contestarPieza(tel, id, p, contexto) {
  const anotar = p.de === 'q' ? Promise.resolve() : puente({ tipo: 'boton', tel, wamid: contexto, accion: p.accion, slug: p.slug });
  const enviar = (async () => {
    const libro = await libroPorSlug(p.slug, p.cat === 'k');
    if (!libro) return false;
    const [salio] = await Promise.all([armarPieza(p, libro).then((formas) => mandarUna(tel, formas)), escribiendo(id)]);
    if (!salio) return false;
    const sigue = seguir(p, libro);
    if (sigue) { await espera(p.accion === 'tarjeta' ? 1200 : 500); await mandar(tel, sigue); }   // primero la pieza, luego los botones
    return true;
  })();
  const [, salio] = await Promise.all([anotar, enviar]);
  if (salio) marcarAtendido(id);
}

// Las palabras de los botones: hablan como la persona, porque al tocarlos se quedan escritos en su chat. Hasta 20 letras con su
// emoji (regla de Meta). Cambian con el libro, para que no sea siempre lo mismo.
export const TOQUES = {
  a: {
    es: { tarjeta: ['✨ Quiero la tarjeta', '✨ Dame la idea', '✨ Cuéntame más'], melodia: ['🎧 Quiero oírlo', '🎧 ¿A qué suena?', '🎧 Ponme su melodía'],
      video: ['🎬 Quiero verlo', '🎬 ¿Y en video?', '🎬 Muéstramelo'], libro: ['📖 Quiero el libro', '📖 Quiero abrirlo', '📖 Lo quiero leer'] },
    en: { tarjeta: ['✨ I want the card', '✨ Tell me more', '✨ Give me the idea'], melodia: ['🎧 Let me hear it', '🎧 Play it for me', '🎧 Its melody'],
      video: ['🎬 Show me', '🎬 I want to see it', '🎬 On video?'], libro: ['📖 I want the book', '📖 I want to open it', '📖 I want to read it'] }
  },
  k: {
    es: { tarjeta: ['✨ Cuéntanos más', '✨ Queremos leerla', '✨ ¿Y qué pasó?'], melodia: ['🎧 ¿A qué suena?', '🎧 Queremos oírlo', '🎧 Ponnos la melodía'],
      video: [], libro: ['📖 Queremos el libro', '📖 Queremos abrirlo', '📖 Lo queremos leer'] },
    en: { tarjeta: ['✨ Tell us more', '✨ We want to read it', '✨ What happened?'], melodia: ['🎧 Let us hear it', '🎧 Play it for us', '🎧 Its melody'],
      video: [], libro: ['📖 We want the book', '📖 Let us open it', '📖 Let us read it'] }
  }
};
const LETRA = { tarjeta: 't', melodia: 'm', video: 'v', libro: 'l' };
const semilla = (t) => { let h = 0; for (const c of String(t)) h = ((h << 5) - h + c.codePointAt(0)) | 0; return Math.abs(h); };
const toque = (accion, p, vistas) => {
  const lista = TOQUES[p.cat][p.lang][accion];
  return [['tg2', accion, p.cat, p.slug, p.lang, p.m, p.v, vistas, p.de || 'l'].join('|'), lista[semilla(p.slug + accion) % lista.length]];
};

// Lo que sigue a cada pieza: una frase del libro que no ha visto y los botones de lo que falta. Sin nada que ofrecer, null.
export function seguir(p, libro) {
  const en = p.lang === 'en' && tieneEn(libro), kids = p.cat === 'k';
  const q = Object.assign({}, p, { lang: en ? 'en' : 'es' });
  const vistas = [...new Set((p.vistas || '') + LETRA[p.accion])].join('');
  const hay = { tarjeta: true, melodia: !!musica(libro)[p.m], video: !kids && !!videos(libro)[p.v], libro: true };
  const faltan = ['tarjeta', 'melodia', 'video', 'libro'].filter((a) => hay[a] && !vistas.includes(LETRA[a]));
  if (!faltan.length) return null;
  const f = (en ? libro.frases_en : libro.frases) || [], og = (en ? libro.frases_og_en : libro.frases_og) || [];
  const frase = limpia({ tarjeta: f[2], melodia: f[3], video: og[2], libro: og[3] }[p.accion], 600);
  const pregunta = {
    es: { tarjeta: kids ? '¿Les dieron ganas de abrirlo?' : '¿Te dieron ganas de abrirlo?', melodia: kids ? '¿Con qué siguen?' : '¿Con qué sigues?',
      video: '¿Te quedaste con ganas de más?', libro: kids ? 'Mientras lo abren:' : 'Mientras lo abres:' },
    en: { tarjeta: kids ? 'Do you feel like opening it together?' : 'Do you feel like opening it?', melodia: 'What comes next?', video: 'Want some more?', libro: 'While you open it:' }
  }[en ? 'en' : 'es'][p.accion];
  return conBotones((frase ? frase + '\n\n' : '') + pregunta, faltan.slice(0, 3).map((a) => toque(a, q, vistas)));
}

const conBotones = (cuerpo, botones) => ({ type: 'interactive', interactive: { type: 'button', body: { text: recorta(cuerpo, 1024) },
  action: { buttons: botones.map(([id, title]) => ({ type: 'reply', reply: { id, title } })) } } });
const conLiga = (imagen, cuerpo, boton, url) => ({ type: 'interactive', interactive: Object.assign({ type: 'cta_url' },
  imagen ? { header: { type: 'image', image: { link: imagen } } } : {},
  { body: { text: recorta(cuerpo, 1024) }, action: { name: 'cta_url', parameters: { display_text: boton, url } } }) });
const conTexto = (body, preview) => ({ type: 'text', text: { preview_url: !!preview, body: recorta(body, 4096) } });

// ─────────────── «Quiero mi libro» (C849) y «Queremos un cuento» ───────────────

// El libro de esta semana (el mismo del correo: el primero de la vista del correo), cerrado, y la pregunta de dónde abrirlo. Escogió dónde: su página y, después, cómo seguir:
// su melodía, su video, el de niños y la liga de probar gratis. Si ese libro no se puede abrir así o Meta no lo acepta, su tarjeta y lo mismo, como antes; si los
// botones no salen, el texto con sus ligas. Meta puede repetir el aviso: se contesta una vez.
// Son las palabras de los botones de triggui.com y de triggui.com/kids (fuente/textos.mjs): quien las toca allá, aquí las recibe.
async function contestarSuLibro(tel, id, lang, kids) {
  const [libro] = await Promise.all([libroDeLaSemana(kids), escribiendo(id)]);
  if (!libro) { console.error('wa: «Quiero mi libro» sin catálogo; le llega a Badir en su app'); return; }
  const en = lang === 'en' && tieneEn(libro), cerrado = armarCerrado({ regalo: 'quiero', en, kids }, libro);
  if (cerrado.length && await mandarUna(tel, cerrado)) { marcarAtendido(id); return cuentaDelMes(1); }
  const p = { accion: 'tarjeta', cat: kids ? 'k' : 'a', slug: libro._slug, lang: en ? 'en' : 'es', m: 0, v: 0, vistas: '', de: 'q' };
  const [tarjeta, otro] = await Promise.all([armarPieza(p, libro), libroDeLaSemana(!kids)]);
  await mandarUna(tel, tarjeta);
  await espera(1200);
  if (await mandar(tel, invitacion(libro, otro, p)) ||
      await mandar(tel, conTexto(textoSuLibro(libro, en, await ligasDelLibro(libro, en, kids), kids), true))) marcarAtendido(id);
  await cuentaDelMes(2);
}
// Escogió dónde abrirlo. De quien lo pide no se anota nada: solo cuántas respuestas van en el mes.
async function abrirElDeLaSemana(tel, id, p) {
  const [libro, otro] = await Promise.all([libroPorSlug(p.slug, p.kids), libroDeLaSemana(!p.kids), escribiendo(id)]);
  if (!libro || yaAtendido(id)) return;
  marcarAtendido(id);   // si Meta repite el aviso mientras esto sale, no le llega dos veces
  if (!await mandarUna(tel, await armarHoja(p, libro))) { atendidos.delete(id); return; }
  await espera(1800);
  const en = p.en && tieneEn(libro), sigue = await mandar(tel, invitacion(libro, otro, { accion: 'tarjeta', cat: p.kids ? 'k' : 'a', slug: libro._slug, lang: en ? 'en' : 'es', m: 0, v: 0, vistas: '', de: 'q' }, true));
  await cuentaDelMes(sigue ? 2 : 1);
}
// «🧸 Uno para niños» y «📚 Uno para mí»: el de la otra lista, cerrado también. Si no se puede, su tarjeta.
async function contestarElOtro(tel, id, p, contexto) {
  const [libro] = await Promise.all([libroPorSlug(p.slug, p.cat === 'k'), escribiendo(id)]), cerrado = libro ? armarCerrado({ regalo: 'quiero', en: p.lang === 'en' && tieneEn(libro), kids: p.cat === 'k' }, libro) : [];
  if (cerrado.length && await mandarUna(tel, cerrado)) { marcarAtendido(id); return cuentaDelMes(1); }
  return contestarPieza(tel, id, p, contexto);
}
async function cuentaDelMes(n) {
  const cuenta = await puente({ tipo: 'cuenta', n });   // para el tope del mes: solo el número de respuestas, no de quién
  if (cuenta.ok && cuenta.datos.tope) callado = Date.now() + CACHE_MS;
}

// Hasta tres veces al día por persona, y nada si el mes llegó a su tope. Se recuerda en la memoria de esta instancia y no se guarda en ningún lado.
const VECES_AL_DIA = 3, UN_DIA = 24 * 60 * 60 * 1000;
const pedidos = new Map();
let callado = 0;
export function olvidarPedidos() { pedidos.clear(); callado = 0; }
function pidioDeMas(tel) {
  const ahora = Date.now();
  if (ahora < callado) return true;
  for (const [k, v] of pedidos) if (!v.some((t) => ahora - t < UN_DIA)) pedidos.delete(k);
  const hoy = (pedidos.get(tel) || []).filter((t) => ahora - t < UN_DIA);
  if (hoy.length >= VECES_AL_DIA) return true;
  pedidos.set(tel, hoy.concat(ahora));
  return false;
}

// ─────────────── las puertas del lunes (C1030) ───────────────

const MARCA_PUERTA = MARCA + 'puerta';
const ESPIRAL = APP + 'lunes/espiral/';
const CUANTOS = { es: { 2: 'dos', 3: 'tres', 4: 'cuatro' }, en: { 2: 'two', 3: 'three', 4: 'four' } };

// «tp1|ánimo|puerta|regalo|slug|cuál de sus cuatro lunes»: la arma puMensaje_ del Apps Script. Ánimo: 1, con poca energía; 2, con la cabeza
// revuelta; 3, con ganas. En inglés trae «|en» y en Kids «|k», al final: se contesta con sus palabras, sus libros y sus frases, que están en puertas.json (`en`, `kids` y
// `kids.en`; las de cada pregunta, adentro de ella).
export function leerPuerta(texto) {
  const m = /^tp1\|([123])\|([a-z0-9-]{2,30})\|(frase|melodia|reto)\|([a-z0-9-]{1,90})\|([1-4])(\|en)?(\|k)?$/.exec(String(texto || ''));
  return m ? { animo: Number(m[1]), puerta: m[2], regalo: m[3], slug: m[4], cual: Number(m[5]), en: !!m[6], kids: !!m[7] } : null;
}
// Lo de cada quien en puertas.json: las listas de libros de su catálogo y su idioma, y su versión de una pregunta.
const susListas = (j, en, kids) => { const de = kids ? (j || {}).kids : j; return (en ? (de || {}).en : de) || {}; };
const suPregunta = (j, clave, en, kids) => { const todo = ((j || {}).puertas || {})[clave] || {}, de = kids ? todo.kids || {} : todo; return (en ? de.en : de) || {}; };

// puertas.json, con la misma caché del catálogo. Si no se puede leer, {}: el libro sale igual, sin la frase que contesta a su ánimo.
async function lasPuertas() {
  const url = APP + 'puertas.json';
  let c = cache.get(url);
  if (!c || Date.now() - c.t > CACHE_MS) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
      const j = r.ok ? await r.json() : null;
      if (j && j.puertas) { c = { t: Date.now(), j }; cache.set(url, c); }
    } catch { /* se usa la de antes, si hay */ }
  }
  return (c && c.j) || {};
}

// Se anota primero, para saber si es su primer toque de este lunes. Si la hoja no contesta, su libro sale igual: son tres botones, no más.
async function contestarPuerta(tel, id, p, contexto) {
  const [nota, suyo, j] = await Promise.all([
    puente({ tipo: 'puerta', tel, wamid: contexto, toque: id, animo: p.animo, puerta: p.puerta, slug: p.slug, cual: p.cual }),
    libroPorSlug(p.slug, p.kids), lasPuertas(), escribiendo(id)]);
  const d = nota.ok ? nota.datos : {};
  if (d.repetido) { marcarAtendido(id); return; }
  if (d.tope || Number(d.vez) > 2) return;
  if (Number(d.vez) === 2) {
    const antes = await libroPorSlug(String(d.primero || ''), p.kids);
    if (await mandar(tel, conTexto(yaLeToco(antes, p.en, p.kids)))) marcarAtendido(id);
    return;
  }
  const libro = suyo || await libroDeLaSemana(p.kids);
  if (!libro) { console.error('wa: la puerta sin catálogo'); return; }
  // El libro llega cerrado y pregunta dónde abrirlo. Si Meta no lo acepta, o en su cuarto lunes (el de la Espiral), su libro como siempre.
  const cerrado = p.cual === 4 ? [] : armarCerrado(p, libro, j);
  if (!(cerrado.length && await mandarUna(tel, cerrado)) && !await mandarUna(tel, await armarPuerta(p, libro, j))) return;
  marcarAtendido(id);
  const camino = p.cual === 4 && Array.isArray(d.camino) ? d.camino.slice(-4) : [];
  if (camino.length < 2 || !camino.every((x) => /^[123]$/.test(String(x && x.a)))) return;
  await espera(1800);
  const [dibujo, invita] = await laEspiral(camino, d, j, p.en, p.kids);
  if (await mandar(tel, dibujo) && invita) { await espera(1200); await mandar(tel, invita); }
}

// ─────────────── abre tu libro (C1059) ───────────────

// Los tres lugares donde se puede abrir, con la página que toca en cada uno: la primera, la segunda y la última de las cuatro de su libro. En la app la palabra se ve antes de soltar; aquí
// no: si una página trae una que pesa (cuatro libros de las listas traen alguna), ese lugar abre la de junto y, si no queda otra, ese botón no sale.
const PESAN = /ansiedad|sufrimiento|culpa|soledad|depresi|muerte|miedo|triste|anxiety|suffering|guilt|lonel|depress|death|fear|sad/i;
export function lugares(libro, en) {
  const p = [1, 2, 3, 4].filter((k) => !PESAN.test(String((en ? libro.palabras_en : libro.palabras)[k - 1]))), medio = p.slice(1, -1)[0];
  return [[p[0], 'Al principio', 'At the start'], [medio, 'A la mitad', 'In the middle'], [p.length > 1 ? p[p.length - 1] : 0, 'Casi al final', 'Near the end']].filter((x) => x[0]);
}
// «tp2|página|regalo|slug», con «|en» y «|k» como la del lunes. La arma armarCerrado. «quiero», en el lugar del regalo: lo pidió él, no es el del lunes.
export function leerLugar(texto) {
  const m = /^tp2\|([1-4])\|(frase|melodia|reto|quiero)\|([a-z0-9-]{1,90})(\|en)?(\|k)?$/.exec(String(texto || ''));
  return m ? { hoja: Number(m[1]), regalo: m[2], slug: m[3], en: !!m[4], kids: !!m[5] } : null;
}
// Las dibuja api/hoja.js: 0, el libro cerrado, a lo ancho (c=1); 1 a 4, esa página.
const imagenDe = (p, hoja) => 'https://triggui.com/api/hoja?b=' + p.slug + '&p=' + hoja + (p.en ? '&i=en' : '') + (p.kids ? '&k=1' : '') + (hoja ? '' : '&c=1');
const conImagen = (imagen, m) => ({ type: 'interactive', interactive: Object.assign({}, m.interactive, { header: { type: 'image', image: { link: imagen } } }) });
// La hora de México: de 5 a 12, de 12 a 19 y la noche. Lo que Triggui contesta a cada ánimo cambia con ella, como en la app (`horas` en puertas.json).
const franja = (cuando) => { const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour: 'numeric', hourCycle: 'h23' }).format(cuando)); return h >= 5 && h < 12 ? 'm' : h >= 12 && h < 19 ? 't' : 'n'; };
export const ecoDe = (puerta, animo, cuando) => limpia((((puerta || {}).horas || {})[franja(cuando || new Date())] || [])[animo - 1] || ((puerta || {}).ecos || [])[animo - 1], 120);
// Un libro se puede abrir así si trae sus cuatro palabras, sus cuatro líneas y sus cuatro colores.
const seAbre = (b, en) => !!b && /^[a-z0-9-]{1,90}$/.test(String(b._slug || '')) && Array.isArray(b.colores) && b.colores.length === 4 && [en ? b.palabras_en : b.palabras, en ? b.frases_en : b.frases].every((l) => Array.isArray(l) && l.length === 4 && l.every((x) => String(x || '').trim()));

// Su libro, cerrado: lo que Triggui le contesta a cómo llegó y la pregunta de dónde abrirlo. Sin la imagen, los mismos tres botones.
export function armarCerrado(p, libro, j, cuando) {
  if (!seAbre(libro, p.en) || lugares(libro, p.en).length < 2) return [];
  const q = { slug: libro._slug, en: !!p.en, kids: !!p.kids }, eco = ecoDe(suPregunta(j, p.puerta, p.en, p.kids), p.animo, cuando);
  const pide = p.regalo === 'quiero', donde = p.kids ? (p.en ? '\n\n*Where should we open it?*' : '\n\n*¿Dónde lo abrimos?*') : (p.en ? '\n\n*Where should I open it?*' : '\n\n*¿Dónde lo abro?*');
  const dice = (pide ? (p.kids ? (p.en ? '🧸 This week\'s story is here, still closed.' : '🧸 Aquí está el cuento de esta semana, todavía cerrado.') : (p.en ? '📚 This week\'s book is here, still closed.' : '📚 Aquí está el libro de esta semana, todavía cerrado.'))
    : p.kids ? (p.en ? 'Here\'s your story.' : 'Aquí está su cuento.') : (p.en ? 'Here\'s your book.' : 'Aquí está tu libro.')) + donde;
  const m = conBotones((eco ? eco + ' ' : '') + dice, lugares(libro, q.en).map(([h, es, en]) => ['tp2|' + h + '|' + (p.regalo || 'frase') + '|' + q.slug + (q.en ? '|en' : '') + (q.kids ? '|k' : ''), q.en ? en : es]));
  // A quien lo pide se le dice, chiquito y abajo, cómo le llegan los que siguen (hasta 60 letras, regla de Meta). Si solo ve esto, ya lo sabe.
  if (pide) m.interactive.footer = { text: (q.en ? 'Free for 28 days in your email: triggui.com/en' : '28 días gratis en tu correo: triggui.com') + (q.kids ? '/kids' : '') };
  return [conImagen(imagenDe(q, 0), m), m];
}
// Su página, con el regalo de la semana y un solo botón, que abre esa misma página en la app. Si Meta no acepta la imagen, la línea va escrita.
export async function armarHoja(p, libro) {
  const k = p.hoja - 1, en = p.en && tieneEn(libro), de = deQuien(libro, en), linea = limpia(((en ? libro.frases_en : libro.frases) || [])[k], 500), ruta = APP + (p.kids ? 'kids/t/' : 't/') + libro._slug + '/';
  const toco = p.kids ? (p.en ? 'You got this page of ' : 'Les tocó esta página de ') : (p.en ? 'You got this page of ' : 'Te tocó esta página de ');
  let regalo = p.kids ? (p.en ? 'If it made you think of someone, send it to them.' : 'Si se acordaron de alguien, mándensela.') : (p.en ? 'If it made you think of someone, send it to them.' : 'Si te acordaste de alguien, mándasela.');
  let boton = p.kids ? (p.en ? '📖 Open it together' : '📖 Abrirlo juntos') : (p.en ? '📖 Open my book' : '📖 Abrir mi libro'), url = APP + (p.kids ? 'kids/' : '') + '?libro=' + libro._slug + '&hoja=' + p.hoja + '&de=whatsapp&lang=' + (p.en ? 'en' : 'es') + '&utm_source=whatsapp&utm_medium=sala&utm_content=hoja';
  if (p.regalo === 'reto') regalo = p.kids ? (p.en ? 'Now do it with a paper one: grab the closest story, open it anywhere and read one line out loud.' : 'Ahora háganlo con uno de papel: tomen el cuento que tengan más cerca, ábranlo donde caiga y lean una línea en voz alta.') : (p.en ? 'Now do it with a paper one: grab the closest book, open it anywhere and read one line.' : 'Ahora hazlo con uno de papel: toma el que tengas más cerca, ábrelo donde caiga y lee una línea.');
  const c = p.regalo === 'melodia' ? musica(libro)[0] : null;
  if (c) { regalo = (p.en ? '🎧 And this is how it sounds: *' : '🎧 Y así suena: *') + sinNegritas(c.cancion, 160) + '*' + (limpia(c.artista, 120) ? (p.en ? ', by ' : ', de ') + limpia(c.artista, 120) : '') + '.'; boton = p.kids ? (p.en ? '🎧 Hear it together' : '🎧 Oírlo juntos') : (p.en ? '🎧 Hear my book' : '🎧 Oír mi libro'); if (await existe(ruta + 'pieza/')) url = ruta + 'pieza/' + MARCA_PUERTA; }
  const cuerpo = toco + de + '.\n\n' + regalo;
  return [conLiga(imagenDe({ slug: libro._slug, en, kids: p.kids }, p.hoja), cuerpo, boton, url), conLiga('', linea + '\n\n' + cuerpo, boton, url), conTexto(linea + '\n\n' + cuerpo + '\n' + url, true)];
}
// Escogió dónde. Cada lugar se contesta una vez: lo recuerda la hoja, que también lleva la cuenta del mes. Si la hoja no contesta, su página sale igual.
async function abrirAhi(tel, id, p, contexto) {
  if (p.regalo === 'quiero') return abrirElDeLaSemana(tel, id, p);
  const [nota, libro] = await Promise.all([puente({ tipo: 'hoja', tel, wamid: contexto, toque: id, hoja: p.hoja, slug: p.slug }), libroPorSlug(p.slug, p.kids), escribiendo(id)]);
  const d = nota.ok ? nota.datos : {};
  if (d.repetido) { marcarAtendido(id); return; }
  if (d.tope || yaAtendido(id)) return;
  if (!libro) { console.error('wa: la página sin catálogo'); return; }
  if (await mandarUna(tel, await armarHoja(p, libro))) marcarAtendido(id);
}

const deQuien = (libro, en) => '*' + sinNegritas((en && libro.titulo_en) || libro.titulo, 200) + '*' + (limpia(libro.autor, 80) ? (en ? ', by ' : ', de ') + limpia(libro.autor, 80) : '');
export const yaLeToco = (libro, en, kids) => en ? 'One per Monday' + (libro ? ': today\'s is ' + deQuien(libro, true) + '.' : '.') + '\n\nNext Monday, another question.'
  : 'Uno por lunes' + (libro ? ': hoy ' + (kids ? 'los' : 'te') + ' encontró ' + deQuien(libro) + '.' : '.') + '\n\nEl próximo hay otra pregunta.';

// Su libro, con lo primero que Triggui le contesta a cómo llegó. El regalo cambia de forma: una frase, su melodía o un reto de papel. Siempre termina en
// un solo botón. Si Meta no acepta la imagen o el botón, el texto con su liga.
export async function armarPuerta(p, libro, j) {
  const en = !!p.en && tieneEn(libro), kids = !!p.kids, puerta = suPregunta(j, p.puerta, p.en, kids), listas = susListas(j, en, kids);
  const eco = limpia((puerta.ecos || [])[p.animo - 1], 120), abre = eco ? eco + '\n\n' : '';
  const suya = ['libros', 'reserva'].flatMap((k) => ((listas[k] || {})[p.animo]) || []).find((x) => x[0] === libro._slug), frases = (en ? libro.frases_en : libro.frases) || [];
  const frase = limpia(frases[suya ? suya[1] : 0] || frases[0], 500), ruta = APP + (kids ? 'kids/t/' : 't/') + libro._slug + '/', url = ruta + (en ? 'en/' : '') + MARCA_PUERTA, de = deQuien(libro, en);
  const quiero = kids ? (p.en ? '📖 We want the book' : '📖 Queremos el libro') : (p.en ? '📖 I want the book' : '📖 Quiero el libro');
  const sencillo = [conLiga(suya && suya[2] ? APP + 'lunes/libros/' + (en ? 'en/' : '') + libro._slug + '.jpg' : ruta + (en ? 'og_en.jpg' : 'og.jpg'), abre + frase + '\n\n' + de, quiero, url), conTexto(abre + frase + '\n\n' + de + '\n' + url, true)];
  const c = p.regalo === 'melodia' ? musica(libro)[0] : null;
  if (c) {
    const [hay, hayOg] = await Promise.all([existe(ruta + 'pieza/'), existe(ruta + 'pieza_og.jpg')]);
    const cancion = '🎧 *' + sinNegritas(c.cancion, 160) + '*\n' + limpia(c.artista, 120);
    const primero = kids ? (p.en ? "Today's story starts with its music." : 'El cuento de hoy se oye primero.') : (p.en ? 'Today you hear your book first.' : 'Tu libro de hoy se oye primero.');
    const suena = abre + primero + '\n\n' + cancion + '\n\n' + (p.en ? 'This is how it sounds: ' : 'Así suena ') + de + '.';
    return [conLiga(hayOg ? ruta + 'pieza_og.jpg' : '', suena, kids ? (p.en ? '🎧 Hear it together' : '🎧 Oírlo juntos') : (p.en ? '🎧 Hear my book' : '🎧 Oír mi libro'), hay ? ruta + 'pieza/' + MARCA_PUERTA : url + '&p=1&m=0'), ...sencillo];
  }
  if (p.regalo === 'reto') {
    const reto = kids ? (p.en ? 'Today the challenge is on paper: take the story closest to you, open it anywhere and read one line out loud. That one is yours.\n\nAnd if you want a new one: '
      : 'Hoy el reto es de papel: tomen el cuento que tengan más cerca, ábranlo donde caiga y lean una sola línea en voz alta. Esa es la suya.\n\nY si quieren uno nuevo: ')
      : (p.en ? 'Today the challenge is on paper: take the book closest to you, open it anywhere and read a single line. That one is yours.\n\nAnd if you want a new one: '
        : 'Hoy el reto es de papel: toma el libro que tengas más cerca, ábrelo donde caiga y lee una sola línea. Esa es la tuya.\n\nY si quieres uno nuevo: ');
    return [conLiga('', abre + reto + de + '.\n' + frase, quiero, url), ...sencillo];
  }
  return sencillo;
}

// Su cuarto lunes: el dibujo de su camino (uno por cada combinación de ánimos, ya hecho) con los libros que la encontraron. Si no paga, después, la
// invitación. [dibujo, invitación o null]
export async function laEspiral(camino, d, j, en, kids) {
  // Si a medio camino pasó de adultos a Kids (o al revés), el libro de ese lunes está en el otro catálogo.
  const libros = await Promise.all(camino.map(async (x) => await libroPorSlug(String(x.s || ''), !!kids) || libroPorSlug(String(x.s || ''), !kids)));
  const lineas = camino.map((x, i) => {
    const toque = limpia((suPregunta(j, x.p, en, kids).toques || [])[Number(x.a) - 1], 40);
    return (i + 1) + '. ' + (toque ? toque + ': ' : '') + (libros[i] ? '*' + sinNegritas((en && libros[i].titulo_en) || libros[i].titulo, 90) + '*' : kids ? (en ? 'a story' : 'un cuento') : en ? 'a book' : 'un libro');
  });
  const nombre = limpia(d.nombre, 30), n = CUANTOS[en ? 'en' : 'es'][camino.length];
  const pie = '🌀 ' + (en ? (nombre ? nombre + ', t' : 'T') + 'his is how you showed up these ' + n + ' Mondays, and this is what found you:'
    : (nombre ? nombre + ', a' : 'A') + 'sí ' + (kids ? 'llegaron' : 'llegaste') + ' estos ' + n + ' lunes, y esto ' + (kids ? 'los' : 'te') + ' encontró:') +
    '\n\n' + lineas.join('\n') + (d.miembro ? (en ? '\n\nNext Monday, another question.' : '\n\nEl próximo hay otra pregunta.') : '');
  const plan = 'https://triggui.com/' + (en ? 'en/' : '') + (kids ? 'kids/' : '') + '?utm_source=whatsapp&utm_medium=espiral#planes';
  const sigue = kids ? (en ? 'Shall we keep going?\n\nEvery Monday, a different question to ask out loud and a story for how you show up.' : '¿Seguimos?\n\nCada lunes, una pregunta distinta para hacer en voz alta y un cuento que le queda a cómo llegan.')
    : (en ? 'Shall we keep going?\n\nEvery Monday, a different question and a book for how you show up.' : '¿Seguimos?\n\nCada lunes, una pregunta distinta y un libro que le queda a cómo llegas.');
  return [{ type: 'image', image: { link: ESPIRAL + (kids ? 'kids/' : '') + (en ? 'en/' : '') + camino.map((x) => x.a).join('') + '.jpg', caption: recorta(pie, 1024) } },
    d.miembro ? null : conLiga('', sigue, en ? '🌀 Yes, keep going' : '🌀 Sí, sigamos', plan)];
}

// «otro» es el de la otra lista: el de niños para quien pide su libro, y el de adultos para quien pide un cuento. «ya»: le acaba de tocar una página, así que no se le repite cuál es.
export function invitacion(libro, otro, p, ya) {
  const en = p.lang === 'en', kids = p.cat === 'k', alta = 'https://triggui.com/' + (en ? 'en/' : '') + (kids ? 'kids/' : '') + '?utm_source=whatsapp&utm_medium=quiero#form';
  const titulo = sinNegritas((en && libro.titulo_en) || libro.titulo, 120), autor = limpia(libro.autor, 80);
  const botones = [];
  if (musica(libro)[0]) botones.push(toque('melodia', p, 't'));
  if (!kids && videos(libro)[0]) botones.push(toque('video', p, 't'));
  if (kids) botones.push(toque('libro', p, 't'));
  if (otro) botones.push([['tg2', 'tarjeta', kids ? 'a' : 'k', otro._slug, en && tieneEn(otro) ? 'en' : 'es', 0, 0, '', 'q'].join('|'),
    kids ? (en ? '📚 One for me' : '📚 Uno para mí') : (en ? '🧸 One for kids' : '🧸 Uno para niños')]);
  if (!kids && botones.length < 3) botones.push(toque('libro', p, 't'));
  const este = kids ? (en ? "🧸 This week's story: *" : '🧸 El cuento de esta semana: *') : (en ? "📚 This week's book: *" : '📚 El libro de esta semana: *');
  const siguen = (en ? 'Want the next ones? Free for 28 days in your email: ' : (kids ? '¿Quieren los que siguen? 28 días gratis en tu correo: ' : '¿Quieres los que siguen? 28 días gratis en tu correo: ')) + alta;
  return conBotones(ya ? siguen + '\n\n' + (en ? 'And today, what comes next?' : kids ? 'Y hoy, ¿con qué siguen?' : 'Y hoy, ¿con qué sigues?') : este + titulo + '*' + (autor ? (en ? ', by ' : ', de ') + autor : '') + '.\n\n' + siguen,
  botones.slice(0, 3));
}

// El libro de esta semana: el primero de contenido_manual.json, que es el que lee el correo; con kids, el primero de Kids.
export async function libroDeLaSemana(kids) {
  const url = RAW + (kids ? 'contenido_kids.json' : 'contenido_manual.json');
  let c = cache.get(url);
  if (!c || Date.now() - c.t > CACHE_MS) c = await cargarCatalogo(url);
  const libro = c && c.libros[0];
  return (libro && /^[a-z0-9-]{1,120}$/.test(String(libro._slug || ''))) ? libro : null;
}

// Las ligas de la tarjeta, la melodía y el video, con el mismo criterio que los botones del lunes: la página de la
// melodía o del video si existe; si no, la tarjeta con su melodía o el video en YouTube. Sin melodía o sin video, nada.
const MARCA_QUIERO = MARCA + DE.q;
export async function ligasDelLibro(libro, en, kids) {
  const ruta = APP + (kids ? 'kids/t/' : 't/') + libro._slug + '/';
  const ligas = { tarjeta: ruta + (en ? 'en/' : '') + MARCA_QUIERO, melodia: '', video: '' };
  if (musica(libro).length) {
    ligas.melodia = (await existe(ruta + 'pieza/')) ? ruta + 'pieza/' + MARCA_QUIERO : ruta + (en ? 'en/' : '') + MARCA_QUIERO + '&p=1&m=0';
  }
  const v = kids ? null : videos(libro)[0];
  if (v) ligas.video = (await existe(ruta + 'video/')) ? ruta + 'video/' + MARCA_QUIERO : 'https://youtu.be/' + v.id;
  return ligas;
}

// El texto que sigue a la tarjeta: el libro, una liga por pieza que de verdad trae, probar gratis por correo y Kids.
export function textoSuLibro(libro, en, ligas, kids) {
  const marca = '?utm_source=whatsapp&utm_medium=quiero', sitio = 'https://triggui.com/' + (en ? 'en/' : '');
  const titulo = limpia((en && libro.titulo_en) || libro.titulo, 120), autor = limpia(libro.autor, 80);
  const piezas = [(en ? 'The card: ' : 'La tarjeta: ') + ligas.tarjeta]
    .concat(ligas.melodia ? [(en ? 'The melody: ' : 'La melodía: ') + ligas.melodia] : [],
      ligas.video ? [(en ? 'The video: ' : 'El video: ') + ligas.video] : []).join('\n');
  const este = kids ? (en ? "🧸 This week's story: *" : '🧸 El cuento de esta semana: *') : (en ? "📚 This week's book: *" : '📚 El libro de esta semana: *');
  return este + titulo + '*' + (autor ? (en ? ', by ' : ', de ') + autor : '') + '.\n' + piezas + '\n\n' +
    (en ? 'Want the next ones? Free for 28 days in your email: ' : (kids ? '¿Quieren los que siguen? 28 días gratis en tu correo: ' : '¿Quieres los que siguen? 28 días gratis en tu correo: ')) + sitio + (kids ? 'kids/' : '') + marca + '#form\n' +
    (kids ? (en ? 'For you: ' : 'Para ti: ') + sitio + marca : (en ? 'For kids: ' : 'Para niños: ') + sitio + 'kids/' + marca);
}

// «Quiero mi libro» y «Queremos un cuento», en los dos idiomas, y los comandos del chat («/libro», «/cuento»; «/ajustes» y «/baja»
// ya se entienden, porque allá la diagonal no cuenta). { lang, kids }, o null si escribió otra cosa.
export function pideSuLibro(texto) {
  const t = String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^\s*\/(libro|cuento|book|story)\b/i.test(String(texto || '')) && /^(libro|cuento|book|story)$/.test(t)) return { lang: /libro|cuento/.test(t) ? 'es' : 'en', kids: /cuento|story/.test(t) };
  if (/^(hola )?(quiero (mi|un)( primer)? libro( de (la|esta) semana)?|quiero que el libro me encuentre)( (por favor|porfa|gracias))?$/.test(t)) return { lang: 'es', kids: false };
  if (/^(hi |hello )?(i want (my|a)( first)? book( of the week)?|i want the book to find me)( please)?$/.test(t)) return { lang: 'en', kids: false };
  if (/^(hola )?(quiero|queremos) (un|el|mi|su|nuestro)( primer)? cuento( de (la|esta) semana)?( (por favor|porfa|gracias))?$/.test(t)) return { lang: 'es', kids: true };
  if (/^(hi |hello )?(i|we) want (a|my|our|their)( first)? story( of the week)?( please)?$/.test(t)) return { lang: 'en', kids: true };
  return null;
}

// ─────────────── AJUSTES, la baja, la pausa y volver ───────────────

const FECHA = (iso, en) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  const mes = Number(m[2]) - 1;
  return en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mes] + ' ' + Number(m[3])
    : Number(m[3]) + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][mes];
};
const ajuste = (accion, en, titulo) => ['tga|' + accion + '|' + (en ? 'en' : 'es'), titulo];

// «tga|accion|es o en»: los botones de AJUSTES, de la baja y de la pausa.
export function leerAjuste(texto) {
  const m = /^tga\|(ajustes|baja|pausa|volver|kids|adultos)\|(es|en)$/.exec(String(texto || ''));
  return m ? { accion: m[1], lang: m[2] } : null;
}

function ajustar(tel, id, a) {
  if (a.accion === 'baja') return darDeBaja(tel, id, a.lang === 'en' ? 'stop' : 'baja');
  if (a.accion === 'kids' || a.accion === 'adultos') return cambiarPerfil(tel, id, a.accion);
  if (a.accion === 'pausa' || a.accion === 'volver') return pausarOVolver(tel, id, a);
  return contestarAjustes(tel, id, a.lang);
}

async function contestarAjustes(tel, id, lang) {
  const [r] = await Promise.all([puente({ tipo: 'ajustes', tel }), escribiendo(id)]);
  if (!r.ok && !r.definitivo) return REINTENTAR;
  marcarAtendido(id);
  await mandar(tel, r.ok ? mensajeAjustes(Object.assign({}, r.datos, { lang })) : conTexto(lang === 'en'
    ? "This number gets nothing from Triggui, so there's nothing to change.\n\nWant this week's book? Write «I want my book»."
    : 'A este número no le llega nada de Triggui, así que no hay nada que cambiar.\n\n¿Quieres el libro de esta semana? Escribe «Quiero mi libro».'));
}

// Cómo está la persona y solo los botones que le sirven. d: lo que contestó waComoEsta_ del Apps Script.
export function mensajeAjustes(d) {
  const en = d.lang === 'en', kids = d.perfil === 'kids', fecha = FECHA(d.hasta, en);
  const dice = {
    lunes: en ? 'Every week a book reaches you here' + (kids ? ' to read with your kids' : '') + '. What would you like to change?'
      : 'Cada semana te llega aquí un libro' + (kids ? ' para leer con tus niños' : '') + '. ¿Qué quieres cambiar?',
    pausa: en ? 'You are on a break until ' + fecha + '. After that, your book of the week comes back on its own.'
      : 'Estás en pausa hasta el ' + fecha + '. Después, tu libro de la semana vuelve solo.',
    prueba: en ? 'Nothing else will reach you on WhatsApp: your free trial continues in your email.' : 'Por WhatsApp ya no te llega nada más: tu prueba sigue en tu correo.'
  }[d.estado] || (en ? 'Nothing is reaching you on WhatsApp.' : 'Por WhatsApp no te llega nada.');
  const correo = d.correo ? (en ? '\n\nYour email is changed at the end of any Triggui email.' : '\n\nLo de tu correo se cambia al final de cualquier correo de Triggui.') : '';
  const botones = [];
  if (d.puedePerfil) botones.push(kids ? ajuste('adultos', en, en ? '📚 Switch to adults' : '📚 Pásame a adultos') : ajuste('kids', en, en ? '🧸 Switch to Kids' : '🧸 Pásame a Kids'));
  if (d.estado === 'lunes') botones.push(ajuste('pausa', en, en ? '⏸️ Pause one month' : '⏸️ Un mes de pausa'));
  if (d.estado === 'pausa') botones.push(ajuste('volver', en, en ? '▶️ Resume now' : '▶️ Seguir ya'));
  if (d.estado === 'lunes' || d.estado === 'pausa') botones.push(ajuste('baja', en, en ? '👋 Stop messages' : '👋 Ya no recibirlos'));
  if (d.estado === 'baja' && d.volveria) botones.push(ajuste('volver', en, en ? '↩️ Get them again' : '↩️ Volver a recibir'));
  return botones.length ? conBotones(dice + correo, botones) : conTexto(dice + correo);
}

async function pausarOVolver(tel, id, a) {
  const en = a.lang === 'en';
  const r = await puente({ tipo: a.accion, tel });
  if (!r.ok) {
    if (!r.definitivo) return REINTENTAR;
    marcarAtendido(id);
    console.error('wa: un «' + a.accion + '» que la hoja no pudo marcar (' + r.error + '); le llega a Badir en su app');
    return;
  }
  marcarAtendido(id);
  const d = r.datos || {}, fecha = FECHA(d.hasta, en);
  if (a.accion === 'pausa') {
    return void await mandar(tel, d.estado === 'pausa'
      ? conBotones(en ? 'Done: on a break until ' + fecha + '. After that, your book of the week comes back on its own.'
        : 'Listo: en pausa hasta el ' + fecha + '. Después, tu libro de la semana vuelve solo.', [ajuste('volver', en, en ? '▶️ Resume now' : '▶️ Seguir ya')])
      : conTexto(en ? 'Nothing is reaching you on WhatsApp today, so there is nothing to pause.' : 'Hoy no te llega nada por WhatsApp, así que no hay nada que pausar.'));
  }
  await mandar(tel, conTexto(d.estado === 'lunes'
    ? (en ? 'Great. Everything is as it was: your book of the week keeps reaching you here 💛' : 'Qué bueno. Todo quedó como estaba: tu libro de la semana te sigue llegando por aquí 💛')
    : (en ? 'Done, everything is as it was.' : 'Listo, todo quedó como estaba.')));
}

// La baja se aplica en ese momento y la confirmación trae cómo deshacerla: nadie se queda atrapado en un «¿estás seguro?» y
// nadie se va por accidente. Nunca se confirma sin haberla anotado.
async function darDeBaja(tel, id, palabra) {
  const en = palabra === 'stop';
  const r = await puente({ tipo: 'baja', tel, motivo: 'BAJA' });
  if (r.ok) {
    marcarAtendido(id);
    await mandar(tel, conBotones(en
      ? 'Done: nothing else will reach you on WhatsApp. Thanks for reading with Triggui 💛' + ((r.datos || {}).correo ? '\n\nYour email stays the same. If you want to stop it too, the link is at the end of any email.' : '')
      : 'Listo: por WhatsApp ya no te llega nada más. Gracias por leer con Triggui 💛' + ((r.datos || {}).correo ? '\n\nTu correo sigue igual. Si también lo quieres dejar, la liga está al final de cualquier correo.' : ''),
    [ajuste('volver', en, en ? '↩️ It was a mistake' : '↩️ Fue sin querer')]));
    return;
  }
  if (!r.definitivo) {
    console.error('wa: una baja no se pudo anotar en la hoja (' + r.error + '); Meta reintentará el aviso');
    return REINTENTAR;
  }
  marcarAtendido(id);
  console.error('wa: una baja que la hoja no pudo marcar (' + r.error + '); le llega a Badir en su app');
  await mandar(tel, conTexto(en ? "I didn't find this number on our list. If something still reaches you, tell us here and we will remove it by hand."
    : 'No encontré este número en nuestra lista. Si te sigue llegando algo, dinos por aquí y lo quitamos a mano.'));
}

// C477 · escribió «kids» o «adultos»: el Apps Script cambia su perfil (solo con PERFIL_ACTIVO) y aquí se le confirma
// con la liga del libro de esta semana de su perfil nuevo, dentro de la conversación que él abrió (sin plantilla).
// Si Meta repite el aviso porque la primera vez el puente tardó, el Apps Script regresa la misma respuesta (con
// «repetido») y aquí se confirma entonces; en esta instancia, un aviso ya atendido no se confirma dos veces.
// Apagado o sin fila: no se contesta; lo que escribió le llega a Badir en su app, como hoy.
async function cambiarPerfil(tel, id, perfil) {
  const r = await puente({ tipo: 'perfil', tel, perfil, wamid: id });
  if (r.ok) {
    marcarAtendido(id);
    const d = r.datos || {};
    if (d.perfil === 'kids' || d.perfil === 'adultos') await mandarUna(tel, await mensajePerfil(d));
    return;
  }
  if (!r.definitivo) {
    console.error('wa: un cambio de perfil no se pudo anotar (' + r.error + '); Meta reintentará el aviso');
    return REINTENTAR;
  }
  marcarAtendido(id);
}

// La confirmación del cambio, en el idioma de la persona: el libro de esta semana de su perfil nuevo, con su imagen y su botón, si
// el Apps Script lo encontró; si ese mensaje no sale, el mismo texto con su liga.
async function mensajePerfil(d) {
  const cuerpo = textoPerfil(d), en = d.lang === 'en';
  if (!d.titulo || !d.liga) return [conTexto(cuerpo)];
  const imagen = String(d.liga).split('?')[0].replace(/en\/$/, '') + (en ? 'og_en.jpg' : 'og.jpg');
  const boton = d.perfil === 'kids' ? (en ? '📖 Open it together' : '📖 Abrirlo juntos') : (en ? '📖 Open my book' : '📖 Abrir mi libro');
  return [conLiga((await existe(imagen)) ? imagen : '', cuerpo, boton, d.liga), conTexto(cuerpo + '\n\n' + d.liga, true)];
}

export function textoPerfil(d) {
  const en = d && d.lang === 'en';
  const kids = d && d.perfil === 'kids';
  const libro = (d && d.titulo && d.liga) ? (en ? "\n\nThis week's: *" : '\n\nEl de esta semana: *') + sinNegritas(d.titulo, 200) + '*' : '';
  if (en) {
    return (kids ? 'Done, you are now on Triggui Kids: from now on your books are to read with your kids.' : 'Done, you are back on Triggui for adults.') +
      libro + '\n\n' + (kids ? 'To switch back, write «adults».' : 'For Triggui Kids, write «kids».');
  }
  return (kids ? 'Listo, ya están en Triggui Kids: desde ahora tus libros son para leer con tus niños.' : 'Listo, volviste a Triggui para adultos.') +
    libro + '\n\n' + (kids ? 'Para volver, escribe «adultos».' : 'Para Triggui Kids, escribe «kids».');
}

export async function anotarEstado(s) {
  const estado = String((s && s.status) || '');
  if (!['delivered', 'read', 'failed'].includes(estado)) return;
  const err = (Array.isArray(s.errors) && s.errors[0]) || {};
  await puente({ tipo: 'estado', wamid: String(s.id || ''), tel: String(s.recipient_id || ''), estado,
    codigo: String(err.code || ''), detalle: String(err.title || err.message || '').slice(0, 200) });
}

// Lo que Meta documenta para message_template_status_update (página del 17 de noviembre de 2026).
const EVENTOS_PLANTILLA = ['APPROVED', 'ARCHIVED', 'UNARCHIVED', 'DELETED', 'DISABLED', 'FLAGGED', 'IN_APPEAL',
  'LIMIT_EXCEEDED', 'LOCKED', 'PAUSED', 'PENDING', 'REINSTATED', 'PENDING_DELETION', 'REJECTED'];

// C485 · user_preferences: «stop» deja a la persona de baja en la hoja; «resume» solo se anota (volver a mandarle
// lo decide Badir). Sin teléfono (nombre de usuario sin número compartido) no hay con qué buscarla en la hoja.
export async function anotarPreferencia(u) {
  if (!u || u.category !== 'marketing_messages' || !['stop', 'resume'].includes(u.value)) return;
  const tel = String(u.wa_id || '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(tel)) { console.error('wa: una preferencia de marketing llegó sin teléfono; no se pudo anotar'); return; }
  const id = 'up|' + tel + '|' + u.value + '|' + String(u.timestamp || '');
  if (yaAtendido(id)) return;
  // «cuando» deja que el Apps Script atienda una sola vez el mismo aviso aunque Meta lo repita en otra instancia.
  const r = await puente({ tipo: 'preferencia', tel, valor: u.value, cuando: String(u.timestamp || '').replace(/\D/g, '').slice(0, 12) });
  if (r.ok || r.definitivo) {
    marcarAtendido(id);
    if (!r.ok) console.error('wa: una preferencia de marketing que la hoja no marcó (' + r.error + ')');
    return;
  }
  console.error('wa: una preferencia de marketing no se pudo anotar (' + r.error + '); Meta reintentará el aviso');
  return REINTENTAR;
}

// C485 · message_template_status_update: solo plantillas nuestras (triggui_…) y solo los eventos que documenta Meta.
export async function anotarPlantilla(v, waba, cuando) {
  const nombre = String((v && v.message_template_name) || '');
  const evento = String((v && v.event) || '');
  if (!/^triggui_[a-z0-9_]{1,60}$/.test(nombre) || !EVENTOS_PLANTILLA.includes(evento)) return;
  const otro = (v.other_info && typeof v.other_info === 'object') ? v.other_info : {};
  const id = 'pl|' + String(v.message_template_id || nombre) + '|' + String(v.message_template_language || '') + '|' + evento + '|' + String(cuando || '');
  if (yaAtendido(id)) return;
  const r = await puente({ tipo: 'plantilla', nombre, evento, idioma: limpia(v.message_template_language, 12),
    motivo: limpia(v.reason, 60), titulo: limpia(otro.title, 60), descripcion: limpia(otro.description, 300),
    waba: String(waba || '').replace(/\D/g, '').slice(0, 30), id: String(v.message_template_id || '').replace(/\D/g, '').slice(0, 30),
    cuando: String(cuando || '').replace(/\D/g, '').slice(0, 12) });
  if (r.ok || r.definitivo) { marcarAtendido(id); return; }
  console.error('wa: un aviso de plantilla no se pudo anotar (' + r.error + '); Meta reintentará el aviso');
  return REINTENTAR;
}

// «tg1|accion|a o k|slug|es o en|melodía|video»: la arma waPayload_ del Apps Script (los botones de la plantilla).
// «tg2|…|vistas|de»: la arma este archivo (los botones de las respuestas). vistas: lo que ya vio (t, m, v, l); de: l (el envío
// de la semana) o q («Quiero mi libro»).
export function leerCarga(texto) {
  const c = String(texto || '').split('|');
  const nueva = c[0] === 'tg2' && c.length === 9;
  if (!nueva && !(c[0] === 'tg1' && c.length === 7)) return null;
  const [, accion, cat, slug, lang, m, v, vistas = '', de = 'l'] = c;
  if (!(['tarjeta', 'melodia', 'video'].includes(accion) || (nueva && accion === 'libro')) || !['a', 'k'].includes(cat) || !/^[a-z0-9-]{1,120}$/.test(slug) ||
      !['es', 'en'].includes(lang) || !/^[0-9]$/.test(m) || !/^[0-9]$/.test(v) || !/^[tmvl]{0,4}$/.test(vistas) || !DE[de]) return null;
  if (cat === 'k' && accion === 'video') return null;
  return { accion, cat, slug, lang, m: Number(m), v: Number(v), vistas, de };
}

// Solo la palabra sola: «AJUSTES», «ajustes.», «Pausa», «SETTINGS». Una frase más larga la contesta Badir.
export function palabraDeAjustes(texto) {
  const t = String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(ajustes?|configuracion|opciones|cambios?|una pausa|pausa)$/.test(t)) return 'es';
  if (/^(settings?|options?|changes?|a break|pause|break)$/.test(t)) return 'en';
  return '';
}

// C477 · solo la palabra sola: «kids», «Kids.», «niños» o «adultos», «adults». Una frase más larga la contesta Badir.
export function palabraDePerfil(texto) {
  const t = String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t === 'kids' || t === 'kid' || t === 'ninos' || t === 'triggui kids') return 'kids';
  if (t === 'adultos' || t === 'adulto' || t === 'adults' || t === 'triggui adultos') return 'adultos';
  return '';
}

// Solo la palabra sola: «BAJA», «baja.», «Dar de baja», «STOP». Una frase más larga la contesta Badir.
export function palabraDeBaja(texto) {
  const t = String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t === 'baja' || t === 'dar de baja' || t === 'darme de baja') return 'baja';
  if (t === 'stop' || t === 'unsubscribe') return 'stop';
  return '';
}

// Lo mismo que la sala (/wa) y el Apps Script: las tres primeras con vista previa o con video.
export const tieneEn = (b) => !!(b && b.tarjeta_en && (b.frases_en || []).length);
export const musica = (b) => ((b._musica || {}).candidatos || []).filter((c) => c && c.preview).slice(0, 3);
export const videos = (b) => ((b._video || {}).candidatos || []).filter((c) => c && c.id).slice(0, 3);
const recorta = (s, max) => (s.length > max ? s.slice(0, max - 1).trim() + '…' : s);
const limpia = (t, max) => recorta(String(t == null ? '' : t).replace(/\s+/g, ' ').trim(), max || Infinity);
const sinNegritas = (t, max) => limpia(String(t == null ? '' : t).replace(/[*_~`]/g, ''), max);   // un asterisco en el título rompe las negritas

async function cargarCatalogo(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const j = await r.json();
    const c = { t: Date.now(), libros: Array.isArray(j && j.libros) ? j.libros : [] };
    cache.set(url, c);
    return c;
  } catch { return null; }
}

// Con la caché tibia, un slug que no aparece hace releer el catálogo una vez (puede ser una edición recién publicada).
export async function libroPorSlug(slug, kids) {
  const url = RAW + (kids ? 'contenido_kids.json' : 'contenido_manual.json');
  let c = cache.get(url);
  let fresco = false;
  if (!c || Date.now() - c.t > CACHE_MS) { c = await cargarCatalogo(url); fresco = true; }
  if (!c) return null;
  let libro = c.libros.find((b) => b && b._slug === slug) || null;
  if (!libro && !fresco) {
    c = await cargarCatalogo(url);
    libro = c ? (c.libros.find((b) => b && b._slug === slug) || null) : null;
  }
  return libro;
}
export function limpiarCache() { cache.clear(); }

// Como la sala: solo un 404 (u otra respuesta de error) cuenta como «no hay página»; si la red falla, se usa la página.
async function existe(url) {
  try { return (await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(2000) })).ok; } catch { return true; }
}

// La pieza que pidió, en las formas en que se puede mandar, de la mejor a la de respaldo: la melodía, el video y la tienda van
// con su imagen y un botón; si Meta no lo acepta, el texto con su liga, como la sala de envío.
export async function armarPieza(p, dado) {
  const libro = dado || await libroPorSlug(p.slug, p.cat === 'k');
  if (!libro) return [];
  const en = p.lang === 'en' && tieneEn(libro), kids = p.cat === 'k';
  const ruta = APP + (kids ? 'kids/t/' : 't/') + p.slug + '/';
  const marca = MARCA + DE[p.de || 'l'];
  if (p.accion === 'tarjeta') {
    const f = (en ? libro.frases_en : libro.frases) || [];
    return [{ type: 'image', image: { link: ruta + (en ? 'tarjeta_en.png' : 'tarjeta.png'),
      caption: limpia(f[1 % Math.max(1, f.length)] || f[0] || '', 1024) } }];   // la tarjeta lleva la SIGUIENTE frase
  }
  if (p.accion === 'libro') {
    const titulo = sinNegritas((en && libro.titulo_en) || libro.titulo, 200), autor = limpia(libro.autor, 80);
    const cuerpo = '📖 *' + titulo + '*' + (autor ? (en ? ', by ' : ', de ') + autor : '') + '.\n\n' + (en
      ? (kids ? 'If you already have it, open it on any page and read one paragraph out loud. If not, here it is.' : 'If you already have it, open it on any page and read one paragraph. If not, here it is.')
      : (kids ? 'Si ya lo tienen, ábranlo en cualquier página y lean un párrafo en voz alta. Si todavía no, aquí lo consiguen.' : 'Si ya lo tienes, ábrelo en cualquier página y lee un párrafo. Si todavía no, aquí lo consigues.'));
    const url = ligaDeTienda(libro, en);
    return [conLiga('', cuerpo, en ? '📖 Get it' : '📖 Conseguirlo', url), conTexto(cuerpo + '\n' + url)];
  }
  if (p.accion === 'melodia') {
    const c = musica(libro)[p.m];
    if (!c) return [conTexto(en ? 'This edition has no melody.' : 'Esta edición no trae melodía.')];
    const pagina = ruta + 'pieza/' + (p.m ? p.m + '/' : ''), og = ruta + 'pieza_og' + (p.m ? '_' + p.m : '') + '.jpg';   // la página exacta que se va a mandar
    const [hay, hayOg] = await Promise.all([existe(pagina), existe(og)]);
    const url = hay ? pagina + marca : ruta + (en ? 'en/' : '') + marca + '&p=1&m=' + p.m;
    const pie = limpia(en ? c.pie_en : c.pie, 500);
    const cuerpo = '🎧 *' + sinNegritas(c.cancion, 160) + '*\n' + limpia(c.artista, 120) + (pie ? '\n\n' + pie : '');
    return [conLiga(hayOg ? og : '', cuerpo, en ? '🎧 Listen' : '🎧 Escucharla', url), conTexto(cuerpo + '\n' + url, true)];
  }
  const c = videos(libro)[p.v];
  if (!c) return [conTexto(en ? 'This edition has no video.' : 'Esta edición no trae video.')];
  const pagina = ruta + 'video/' + (p.v ? p.v + '/' : ''), og = ruta + 'video_og' + (p.v ? '_' + p.v : '') + '.jpg';
  const [hay, hayOg] = await Promise.all([existe(pagina), existe(og)]);
  const url = hay ? pagina + marca : 'https://youtu.be/' + c.id;
  const min = Math.round(Number(c.dur || 0) / 60), pie = limpia(en ? c.pie_en : c.pie, 500);
  const datos = [limpia(c.canal, 80), min ? min + ' min' : ''].filter(Boolean).join(' · ');
  const cuerpo = '🎬 *' + sinNegritas(c.titulo || (en ? 'Its video' : 'Su video'), 200) + '*' + (datos ? '\n' + datos : '') + (pie ? '\n\n' + pie : '');
  return [conLiga(hayOg ? og : '', cuerpo, en ? '🎬 Watch it' : '🎬 Ver el video', url), conTexto(cuerpo + '\n' + url, true)];
}

// La liga de compra, por /ir/: en México, la tienda que marcó el horno; fuera, Amazon del país de quien la abre.
export function ligaDeTienda(libro, en) {
  const t = libro.tienda_compra || {};
  const q = new URLSearchParams({ a: 'comprar', t: libro.titulo || '' });
  if (libro.titulo_en) q.set('te', libro.titulo_en);
  if (libro.autor) q.set('au', libro.autor);
  if (t.tienda) q.set('tn', t.tienda);
  if (t.url) q.set('u', t.url);
  q.set('i', en ? 'en' : 'es'); q.set('s', libro._slug || ''); q.set('o', 'whatsapp');
  return APP + 'ir/?' + q.toString();
}

// Manda la primera forma que Meta acepte. false si ninguna (o si no hay qué mandar).
async function mandarUna(tel, formas) {
  for (const f of formas) if (await mandar(tel, f)) return true;
  return false;
}

// Mientras llega la respuesta, su mensaje sale leído y ve «escribiendo…». Si Meta no lo acepta, no pasa nada.
async function escribiendo(id) {
  if (!/^wamid\./.test(id)) return;
  try {
    await fetch(`https://graph.facebook.com/${version()}/${encodeURIComponent(env('WA_NUMERO_ID'))}/messages`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + env('WA_TOKEN'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: id, typing_indicator: { type: 'text' } }), signal: AbortSignal.timeout(3000) });
  } catch { /* es un detalle: la respuesta sale igual */ }
}

export async function mandar(tel, mensaje) {
  try {
    const r = await fetch(`https://graph.facebook.com/${version()}/${encodeURIComponent(env('WA_NUMERO_ID'))}/messages`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env('WA_TOKEN'), 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ messaging_product: 'whatsapp', recipient_type: 'individual', to: tel }, mensaje)),
      signal: AbortSignal.timeout(5000)
    });
    return r.ok;
  } catch { return false; }
}

// El puente al Apps Script (doPost, action=wa_puente).
//   ok: el Apps Script dijo ok.  definitivo: dijo que no con su razón («sin_fila», «clave», «tel»…): reintentar no cambia nada.
//   Lo demás (red, tiempo, candado ocupado, respuesta que no es JSON) es pasajero: definitivo es false.
export async function puente(datos) {
  const cuerpo = new URLSearchParams({ action: 'wa_puente', clave: env('WA_PUENTE_CLAVE') });
  for (const [k, v] of Object.entries(datos)) cuerpo.set(k, String(v == null ? '' : v));
  try {
    const r = await fetch(env('WA_PUENTE_URL'), { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return { ok: false, definitivo: false, error: 'http' };
    const j = await r.json();
    if (j && j.ok === true) return { ok: true, definitivo: true, error: '', datos: j };   // datos: lo que contestó (C477)
    const error = (j && typeof j.error === 'string') ? j.error : '';
    // «clave» es de configuración: se arregla en Vercel o en el Apps Script, así que tampoco es definitivo.
    return { ok: false, definitivo: !!error && error !== 'clave', error: error || 'pasajero' };
  } catch { return { ok: false, definitivo: false, error: 'red' }; }
}
