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
//      puente (solo con PERFIL_ACTIVO en el Apps Script) y se lo confirma con el de esta
//      semana, ya abierto.
//   8. «Quiero mi libro» (C849, opción A, go de Badir del 13 de diciembre de 2026): le manda al
//      instante el libro de esta semana, ya abierto: su primera página, «Te abrí un libro.» y un
//      botón, «Pasa la página», que cae en la app (C1090, go de Badir del 28 de diciembre de 2026,
//      23:08). Un solo mensaje; al pie, los 28 días gratis. También «¡Hola! Quiero que el libro me
//      encuentre», el mensaje ya escrito del botón de triggui.com. No toca la hoja ni anota a quien
//      escribe: el permiso de WhatsApp se da en el formulario, como siempre. Si el catálogo no se
//      lee, no contesta y le llega a Badir.
//   9. Las puertas del lunes (C1030, 25 de diciembre de 2026): el toque de la pregunta de la semana, que desde el 4 de enero de 2027 sale solo si Meta no ha aprobado «Te abrí un libro».
//      Un toque, un libro ya abierto, y ahí termina: no es una plática y no la contesta ninguna inteligencia artificial. Al segundo toque se le recuerda que ya está abierto; al tercero, nada.
//      En su cuarto lunes, además, su Espiral. Las palabras viven en app.triggui.com/puertas.json. Adultos y Kids, en español y en inglés: a la familia se le contesta con un cuento y se le habla
//      de ustedes. El libro cerrado que preguntaba dónde abrirlo (C1059) duró del 27 al 29 de diciembre: era un paso de más; sus botones siguen contestando en los teléfonos que los tienen.
//  10. El tope: «Quiero mi libro» se contesta hasta tres veces al día por persona, y el Apps Script cuenta las respuestas del
//      mes (sin decir de quién): a las 900 el robot se calla hasta el día 1, para no pasar de las 1,000 que regala Meta.
//  11. La foto de un libro (C1060, go de Badir del 27 de diciembre de 2026, 14:18): Badir manda la foto o la captura de un libro que vio, y
//      desde aquí entra a la lista de los que van a salir (api/_foto.js). Solo él: de cualquier otra persona, la foto le llega a su app.
//  12. Su video y su melodía se vuelven a pedir por aquí (C1094, encargo de Badir del 29 de diciembre de 2026, 08:23: «ya ni en whatsapp se puede pedir»): medio minuto después de «Quiero mi libro» llegan en
//      botones, junto con «Otro libro» (hasta tres al día). También con la palabra sola: «video», «melodía», «otro». Y en la semana que le toca (paPieza_, en el Apps Script), la plantilla del lunes trae el suyo.
//  13. «Hola» y «¿cuánto cuesta?» (C1100): a quien solo saluda, o pregunta qué es Triggui, se le abre un libro; a quien pregunta el precio, los tres planes y un botón.
//  14. Quien llega de un anuncio (C1107, encargo de Badir del 30 de diciembre de 2026, 00:05): se le contesta siempre, haya escrito lo que haya escrito, y se le abre el mismo libro del anuncio.
//  15. Apuntarse con un toque (go de Badir del 30 de diciembre de 2026, 09:14): medio minuto después de abrirle su libro a quien escribió, si todavía no le llega uno cada lunes, se le pregunta; con «Sí, cada lunes» queda
//      en la hoja 28 días, gratis. El mensaje del lunes le pregunta lo mismo, con «No, gracias» a un lado, a quien está en la lista sin haberlo pedido. Si contesta escribiendo «sí» o «no», también vale.
//  16. «Sí, quiero uno cada lunes» (encargo de Badir del 30 de diciembre de 2026, 22:16: «ojalá quien diga que sí pues ya le llegué a su whatsapp no y se suscriba y pague?»): es el mensaje ya escrito de triggui.com/si,
//      la liga que se le contesta en LinkedIn a quien dijo que sí. Ya decidió: queda en la hoja en ese momento y la misma respuesta trae el primero, ya abierto. A quien ya tuvo sus 28 días y vuelve a pedir un libro
//      se le dice, una vez por semana cuando mucho, cómo seguir, con un botón que abre el pago (triggui.com/seguir).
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
import { esEEUU, CADA_LUNES } from './_eeuu.js';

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
export const version = () => (/^v\d{2}\.\d$/.test(env('WA_VERSION')) ? env('WA_VERSION') : 'v26.0');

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
        const nombres = new Map((Array.isArray(v.contacts) ? v.contacts : []).map((c) => [String((c || {}).wa_id || ''), String(((c || {}).profile || {}).name || '')]));
        for (const m of (Array.isArray(v.messages) ? v.messages : [])) tareas.push(atenderMensaje(m, nombres.get(String((m || {}).from || '')) || ''));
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

export async function atenderMensaje(m, nombre) {
  const tel = String((m && m.from) || '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(tel)) return;
  const id = String(m.id || '');
  if (yaAtendido(id)) return;
  if (m.referral && /^(ad|post)$/.test(m.referral.source_type || '')) anotarAnuncio(tel, id, m.referral);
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
    if (p && p.de === 'q' && p.accion === 'tarjeta' && !p.vistas) return abrirOtro(tel, id, p.lang, p.cat === 'k', p.slug);   // «📖 Otro libro»; y «🧸 Uno para niños» y «📚 Uno para mí», de los mensajes de antes
    if (p) return contestarPieza(tel, id, p, String((m.context || {}).id || ''));
    const a = leerAjuste(carga);
    if (a) return ajustar(tel, id, a);
    const s = leerSi(carga);
    if (s) return s.si ? apuntar(tel, id, s, nombre) : darDeBaja(tel, id, s.en ? 'stop' : 'baja', 'No, gracias');
    return;
  }
  if (m.type === 'text' && m.text) {
    const palabra = palabraDeBaja(m.text.body);
    if (palabra) return darDeBaja(tel, id, palabra);
    const ajustes = palabraDeAjustes(m.text.body);
    if (ajustes) return contestarAjustes(tel, id, ajustes);
    const perfil = palabraDePerfil(m.text.body);
    if (perfil) return cambiarPerfil(tel, id, perfil);
    const cada = pideCadaLunes(m.text.body);
    if (cada) return apuntarYAbrir(tel, id, cada, nombre);
    const pide = pideSuLibro(m.text.body);
    if (pide && !pidioDeMas(tel)) return contestarSuLibro(tel, id, pide.lang, pide.kids);
    const pieza = pidePieza(m.text.body);
    if (pieza) return contestarPalabra(tel, id, pieza);
    const cuanto = preguntaCuanto(m.text.body);
    if (cuanto) return decirPlanes(tel, id, cuanto);
    const dijo = diceSiONo(m.text.body);
    if (dijo) { const r = await contestarSiONo(tel, id, dijo, nombre); if (r !== SIN_PREGUNTA) return r; }
    const hola = saluda(m.text.body) || vieneDeAnuncio(m);
    if (hola && Date.now() - ((ultimos.get(tel) || {}).t || 0) > UN_DIA && !pidioDeMas(tel)) return contestarSuLibro(tel, id, hola, false, m.referral ? await libroDelAnuncio(m.referral) : null, HOLA[hola]);
  }
  // De un anuncio también se puede llegar con una foto, un audio o una carita: igual se le abre su libro.
  if (m.type !== 'text' && vieneDeAnuncio(m) && Date.now() - ((ultimos.get(tel) || {}).t || 0) > UN_DIA && !pidioDeMas(tel)) return contestarSuLibro(tel, id, 'es', false, await libroDelAnuncio(m.referral), HOLA.es);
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

// El libro de esta semana (el primero de la vista del correo), ya abierto: su primera página y un botón, y chiquito, abajo, cómo llegan los que siguen (C1090: un solo mensaje; antes eran dos
// o tres). Meta puede repetir el aviso: se contesta una vez. De quien lo pide no se anota nada: solo cuántas respuestas van en el mes.
// Son las palabras de los botones de triggui.com y de triggui.com/kids (fuente/textos.mjs): quien las toca allá, aquí las recibe.
// regalo: 'si' a quien se acaba de apuntar (sin el renglón chiquito de los 28 días por correo: ya los tiene). luego: lo que llega medio minuto después; si no se dice, la pregunta o lo que también trae su libro.
async function contestarSuLibro(tel, id, lang, kids, dado, cuerpo, { regalo = 'quiero', luego = async (libro) => await preguntaSiQuiere(tel, !!kids, lang === 'en') || await loQueTambien(tel, libro, !!kids, lang === 'en') } = {}) {
  const [libro] = await Promise.all([dado || libroDeLaSemana(kids), escribiendo(id)]), en = lang === 'en';
  if (!libro) { console.error('wa: «Quiero mi libro» sin catálogo; le llega a Badir en su app'); return; }
  if (yaAtendido(id)) return;
  marcarAtendido(id);   // si Meta repite el aviso mientras esto sale, no le llega dos veces
  if (!await mandarUna(tel, armarPagina({ regalo, en, kids, cuerpo }, libro))) { atendidos.delete(id); return; }
  ultimos.set(tel, { t: Date.now(), slug: libro._slug, kids: !!kids, lang, tuvo: ((ultimos.get(tel) || {}).tuvo || []).concat(libro._slug).slice(-20) });
  await cuentaDelMes(1, tel);
  return deFondo(async () => { await espera(MEDIO_MINUTO); if (seCalla(tel)) return; const x = await luego(libro); if (x && await mandar(tel, x)) await cuentaDelMes(1, tel); });
}

// ─────────────── «Hola» y «¿cuánto cuesta?» (C1100) ───────────────

// Quien llega por primera vez casi nunca escribe «Quiero mi libro»: escribe «hola» o «precio», y se quedaba esperando a Badir. Al «hola» se le abre un libro, que es la manera más corta de decir
// qué es Triggui (una vez al día); a quien pregunta cuánto cuesta se le dicen los tres planes, con las palabras de triggui.com y un botón. Solo si escribió eso y nada más: lo demás le llega a
// Badir en su app, como siempre. Los precios son los de fuente/textos.mjs (la prueba los compara).
// Lo primero que lee dice qué es Triggui y qué tiene enfrente, para que no lo tenga que adivinar (Badir, 30 de diciembre de 2026, 00:06: «todo debe ser claro entendible»).
const HOLA = { es: '¡Hola! Triggui te da un pedacito de un libro en treinta segundos. Este ya está abierto.', en: 'Hi! Triggui gives you a little piece of a book in thirty seconds. This one is already open.' };
const LOS_PLANES = {
  es: ['Los planes de Triggui 📚\n\n• Básico, $129 MXN al mes: un libro cada lunes en tu correo.\n\n• Completo, $149 MXN al mes: dos libros a la semana en tu correo, lunes y jueves. Y cada lunes, por WhatsApp, otro libro ya abierto.\n\n• Anual, $1,490 MXN al año: todo lo de Completo. Pagas 10 meses y recibes 12.\n\nEmpieza con 28 días gratis en tu correo, sin datos de pago. Después, el que prefieras.', 'Ver los planes', 'https://triggui.com/?utm_source=whatsapp&utm_medium=planes#planes'],
  en: ["Triggui's plans 📚\n\n• Basic, $129 MXN a month (about US$7): one book every Monday in your email.\n\n• Complete, $149 MXN a month (about US$8): two books a week in your email, Monday and Thursday. And every Monday, on WhatsApp, another book, already open.\n\n• Yearly, $1,490 MXN a year (about US$77): everything in Complete. Pay for 10 months, get 12.\n\nStart with 28 days free in your email, no payment details. Then pick the one you like. You pay in your own currency.", 'See the plans', 'https://triggui.com/en/?utm_source=whatsapp&utm_medium=planes#planes']
};
/** A un número de Estados Unidos no se le ofrece lo que Meta no entrega ahí. */
const SIN_LUNES_AQUI = { es: ' Y cada lunes, por WhatsApp, otro libro ya abierto.', en: ' And every Monday, on WhatsApp, another book, already open.' };
const soloLetras = (texto) => String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const SALUDOS = '(?:hola+|holi+|ola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|saludos)', GREETINGS = '(?:hi+|hello+|hey+|good (?:morning|afternoon|evening))';
const PIDE = '(?:quiero|quisiera|me das|me dan|me pasas|me pueden dar|me puedes dar|me podrian dar|me podrias dar|puedes darme|pueden darme|podrias darme|podrian darme|mandame|dame|necesito|busco)', DE_ESTO = '(?: (?:de|sobre|acerca de|en) (?:triggui|esto|este anuncio|este video|la app|los libros))?';
const DICE_HOLA = { es: [new RegExp('^' + SALUDOS + '(?: (?:' + SALUDOS + '|como estas|como estan|triggui))*$'),
    new RegExp('^(?:' + SALUDOS + ' )*(?:' + PIDE + ' )?(?:mas )?(?:info|informes|informacion|detalles)' + DE_ESTO + '(?: (?:por favor|porfa|gracias))?$'),
    new RegExp('^(?:' + SALUDOS + ' )*(?:(?:me interesa|me intereso|me llamo la atencion|estoy interesad[oa]|(?:quiero|quisiera|me gustaria) saber mas|cuentame mas|platicame mas)' + DE_ESTO + '|(?:vi|acabo de ver|vengo (?:de|por)|llegue por) (?:su|tu|el|un|este) (?:anuncio|video|reel|publicacion|post)(?: (?:en|de) (?:facebook|instagram|tiktok|youtube|whatsapp))?)(?: (?:por favor|porfa|gracias))?$'),
    new RegExp('^(?:' + SALUDOS + ' )*(?:que es (?:esto|triggui)|de que se trata(?: esto| triggui)?|como funciona(?: esto| triggui)?)$')],
  en: [new RegExp('^' + GREETINGS + '(?: (?:there|triggui))?$'), new RegExp('^(?:' + GREETINGS + ' )?(?:what is (?:this|triggui)|how does (?:this|it|triggui) work|(?:can i (?:get|have) |could i (?:get|have) |i want |i would like )?(?:more )?(?:info|information|details)(?: (?:on|about) (?:this|triggui))?|tell me more(?: about (?:this|triggui))?|i (?:am|m) interested(?: in (?:this|triggui))?)(?: please)?$')] };
const DICE_CUANTO = { es: [new RegExp('^(?:' + SALUDOS + ' )*(?:(?:y )?cuanto (?:cuesta|cuestan|vale|valen|sale|cobran|es)(?: (?:triggui|el plan|los planes|la suscripcion))?(?: (?:al mes|mensual))?|(?:que |cual es el |cuales son los |los |el )?(?:precio|precios|costo|costos|planes)(?: (?:tiene|tienen))?(?: (?:de triggui|triggui))?|suscripcion|suscribirme|(?:quiero|quisiera|me quiero|como|como puedo) (?:suscribirme|suscribir|me suscribo|pagar|pago|un plan|el plan (?:basico|completo|anual)))(?: (?:por favor|porfa|gracias))?$')],
  en: [new RegExp('^(?:' + GREETINGS + ' )?(?:how much(?: (?:is|does) (?:it|this|triggui))?(?: cost)?|price|prices|pricing|plans|the plans|what are the (?:plans|prices)|subscribe|(?:i want to|how do i|how can i) (?:subscribe|pay|sign up))(?: please)?$')] };
const enQueIdioma = (dice, t) => ['es', 'en'].find((l) => dice[l].some((x) => x.test(t))) || '';
/** Escribió solo un saludo, o «info», o «¿qué es Triggui?»: 'es', 'en' o ''. */
export const saluda = (texto) => (/^[\s👋🙋🖐✋🤚🏻🏼🏽🏾🏿\u200d\ufe0f♂♀]+$/u.test(String(texto || '')) && /[👋🙋🖐✋🤚]/u.test(texto) ? 'es' : enQueIdioma(DICE_HOLA, soloLetras(texto)));
/** Meta dice de qué anuncio o publicación viene un primer mensaje (`referral`, C1107). A quien llega así se le contesta siempre, haya escrito lo que haya escrito: ya pagamos por que llegara. El idioma, el de su mensaje. */
export const vieneDeAnuncio = (m) => (/^(ad|post)$/.test(((m || {}).referral || {}).source_type || '') ? (/\b(hi|hello|hey|can|get|more|info on|this|please|the|what|how|book)\b/.test(soloLetras((m.text || {}).body)) && !saludaEn(m, 'es') ? 'en' : 'es') : '');
const saludaEn = (m, l) => DICE_HOLA[l].some((x) => x.test(soloLetras((m.text || {}).body)));
/** El libro del anuncio: el que tiene su primera página escrita en el texto o en el título. Así, lo que vio es lo que se le abre. Si no se reconoce, el de esta semana. */
async function libroDelAnuncio(r) {
  const dice = ' ' + soloLetras([r.headline, r.body].filter(Boolean).join(' ')) + ' '; if (dice.length < 14) return null;
  try {
    const url = APP + 'paginas.json', c = cache.get(url); let j = c && Date.now() - c.t < CACHE_MS ? c.j : null;
    if (!j) { const x = await fetch(url, { signal: AbortSignal.timeout(4000) }); j = x.ok ? await x.json() : null; if (j) cache.set(url, { t: Date.now(), j }); }
    const l = Object.entries((j || {}).libros || {}).find(([, x]) => [x.p, x.P].some((p) => { const t = soloLetras(String((p || [])[0] || '')); return t.length > 11 && dice.includes(' ' + t + ' '); }));
    return l ? await libroPorSlug(l[0], false) : null;
  } catch { return null; }
}
/** Preguntó cuánto cuesta, o cómo se suscribe, y nada más: 'es', 'en' o ''. */
export const preguntaCuanto = (texto) => enQueIdioma(DICE_CUANTO, soloLetras(texto));
async function decirPlanes(tel, id, lang) {
  if (pidioDeMas(tel + '|planes') || yaAtendido(id)) return;
  marcarAtendido(id); await escribiendo(id); const [completo, boton, url] = LOS_PLANES[lang], cuerpo = esEEUU(tel) ? completo.replace(SIN_LUNES_AQUI[lang], '') : completo;
  if (!await mandarUna(tel, [conLiga('', cuerpo, boton, url), conTexto(cuerpo + '\n\n' + url, false)])) { atendidos.delete(id); return; }
  await cuentaDelMes(1, tel);
}

// ─────────────── lo que también trae su libro (C1094) ───────────────

const MEDIO_MINUTO = 26000;   // lo que tarda en pasar sus páginas y regresar al chat; la función vive hasta 60 segundos
const ultimos = new Map();    // el último libro que se le abrió a cada quien, solo en la memoria de esta instancia: para que «video» sea el de ese libro y «otro», otro
export function olvidarUltimos() { ultimos.clear(); }
const TAMBIEN = { es: ['Este libro también se oye.', 'Este libro también se ve y se oye.'], en: ['This book also comes with a melody.', 'This book also comes with a video and a melody.'], esk: ['Este cuento también se oye.'], enk: ['This story also comes with a melody.'] };
const OTRO = { es: '📖 Otro libro', en: '📖 Another book', esk: '📖 Otro cuento', enk: '📖 Another story' };
const POR_HOY = { es: 'Por hoy ya van tres. Mañana hay más, y en la app siempre: app.triggui.com', en: "That's three for today. There's more tomorrow, and always in the app: app.triggui.com" };

// Los libros de los lunes que además tienen su página de melodía o de video (app.triggui.com/lunes/paginas.json: melodia, melodia_kids y video).
async function losDelLunes() {
  const url = APP + 'lunes/paginas.json', c = cache.get(url);
  if (c && Date.now() - c.t < CACHE_MS) return c.j;
  try { const r = await fetch(url, { signal: AbortSignal.timeout(4000) }), j = r.ok ? await r.json() : null; if (j) cache.set(url, { t: Date.now(), j }); return j || {}; } catch { return {}; }
}
async function unoDe(lista, tel) {
  const tuvo = (ultimos.get(tel) || {}).tuvo || [], l = (Array.isArray(lista) ? lista : []).filter((s) => /^[a-z0-9-]{1,120}$/.test(String(s))), faltan = l.filter((s) => !tuvo.includes(s));
  return faltan.length ? faltan[Math.floor(Math.random() * faltan.length)] : '';
}
/** Una línea y sus botones: su video, su melodía y otro libro. Las palabras de los dos primeros son las de siempre (TOQUES) y cambian con el libro. null si no trae nada. */
export async function loQueTambien(tel, libro, kids, en) {
  const l = en && tieneEn(libro) ? 'en' : 'es', p = { cat: kids ? 'k' : 'a', slug: libro._slug, lang: l, m: 0, v: 0, de: 'q' }, v = !kids && videos(libro).length > 0, m = musica(libro).length > 0;
  if (!v && !m) return null;
  const d = await losDelLunes(), otro = quedanHoy(tel) ? await unoDe(kids ? d.melodia_kids : d.melodia, tel) : '', botones = [v && toque('video', p, ''), m && toque('melodia', p, ''), otro && [['tg2', 'tarjeta', p.cat, otro, l, 0, 0, '', 'q'].join('|'), OTRO[l + (kids ? 'k' : '')]]].filter(Boolean);
  return conBotones(TAMBIEN[l + (kids ? 'k' : '')][v && m ? 1 : 0], botones);
}
/** «Otro libro», con el botón o escrito: hasta tres al día, contando el primero. */
async function abrirOtro(tel, id, lang, kids, slug) {
  if (pidioDeMas(tel)) { if (yaAtendido(id) || seCalla(tel)) return; marcarAtendido(id); return void await mandar(tel, conTexto(POR_HOY[lang === 'en' ? 'en' : 'es'])); }
  return contestarSuLibro(tel, id, lang, kids, await libroPorSlug(slug, kids));
}
/** Escribió solo la palabra: «video», «su melodía», «otro libro». { accion, lang, kids }, o null si escribió otra cosa. */
export function pidePieza(texto) {
  const t = String(texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  let m = /^(?:quiero |dame |mandame |ponme |ver |oir )?(?:el |la |su |un |una )?(video|melodia|musica|cancion)(?: (?:por favor|porfa))?$/.exec(t); if (m) return { accion: m[1] === 'video' ? 'video' : 'melodia', lang: m[1] === 'video' && t === 'video' ? '' : 'es' };
  m = /^(?:i want |show me |play |send me )?(?:the |its |a )?(video|melody|music|song)(?: please)?$/.exec(t); if (m) return { accion: m[1] === 'video' ? 'video' : 'melodia', lang: 'en' };
  m = /^(?:quiero |dame |abreme )?otro(?: (libro|cuento))?(?: (?:por favor|porfa))?$/.exec(t); if (m) return { accion: 'otro', lang: 'es', kids: m[1] ? m[1] === 'cuento' : undefined };
  m = /^(?:i want )?another(?: (book|story|one))?(?: please)?$/.exec(t); return m ? { accion: 'otro', lang: 'en', kids: m[1] === 'story' ? true : m[1] === 'book' ? false : undefined } : null;
}
async function contestarPalabra(tel, id, q) {
  const u = ultimos.get(tel) || {}, kids = q.kids === undefined ? !!u.kids : q.kids, lang = q.lang || u.lang || 'es', d = await losDelLunes();
  if (q.accion === 'otro') { const s = await unoDe(kids ? d.melodia_kids : d.melodia, tel); return s ? abrirOtro(tel, id, lang, kids, s) : undefined; }
  if (pidioDeMas(tel + '|pieza')) return;
  const accion = kids ? 'melodia' : q.accion, trae = (b) => !!b && (accion === 'video' ? videos(b) : musica(b)).length > 0;   // en Kids no hay video: va su melodía
  let libro = u.slug ? await libroPorSlug(u.slug, u.kids) : await libroDeLaSemana(kids);
  if (!trae(libro)) { const s = await unoDe(accion === 'video' ? d.video : kids ? d.melodia_kids : d.melodia, tel); libro = s ? await libroPorSlug(s, kids) : null; }   // ese libro no trae: el de otro que sí
  if (!trae(libro)) return;
  return contestarPieza(tel, id, { accion, cat: kids ? 'k' : 'a', slug: libro._slug, lang, m: 0, v: 0, vistas: '', de: 'q' }, '');
}
async function cuentaDelMes(n, tel) {
  if (noCuesta(tel)) return;
  const cuenta = await puente({ tipo: 'cuenta', n });   // para el tope del mes: solo el número de respuestas, no de quién
  if (cuenta.ok && cuenta.datos.tope) callado = Date.now() + CACHE_MS;
}

// Hasta tres veces al día por persona, y nada si el mes llegó a su tope. Se recuerda en la memoria de esta instancia y no se guarda en ningún lado.
const VECES_AL_DIA = 3, UN_DIA = 24 * 60 * 60 * 1000;
const pedidos = new Map();
let callado = 0;
// Quien llegó de un anuncio: por 72 horas Meta no cobra lo que se le conteste. No cuenta para el tope del mes, ni se le deja de contestar por él. Se recuerda en esta instancia; si no lo recuerda, cuenta como cualquiera.
const deAnuncio = new Map(), TRES_DIAS = 72 * 60 * 60 * 1000;
const noCuesta = (tel) => Date.now() - (deAnuncio.get(String(tel || '').split('|')[0]) || 0) < TRES_DIAS;
const seCalla = (tel) => Date.now() < callado && !noCuesta(tel);
export function olvidarPedidos() { pedidos.clear(); deAnuncio.clear(); callado = 0; }
const quedanHoy = (tel) => !seCalla(tel) && (pedidos.get(tel) || []).filter((t) => Date.now() - t < UN_DIA).length < VECES_AL_DIA;
function pidioDeMas(tel) {
  const ahora = Date.now();
  if (seCalla(tel)) return true;
  for (const [k, v] of pedidos) if (!v.some((t) => ahora - t < UN_DIA)) pedidos.delete(k);
  const hoy = (pedidos.get(tel) || []).filter((t) => ahora - t < UN_DIA);
  if (hoy.length >= VECES_AL_DIA) return true;
  pedidos.set(tel, hoy.concat(ahora));
  return false;
}

// ─────────────── apuntarse con un toque (30 de diciembre de 2026) ───────────────

// «tgs|si o no|a o k|es o en|de dónde»: «Sí, cada lunes» y «No, gracias». De dónde: l, el mensaje del lunes (lo arma apCarga_ del Apps Script); c, de aquí, a quien escribió; a, de aquí, a quien llegó de un anuncio.
export function leerSi(texto) {
  const m = /^tgs\|(si|no)\|(a|k)\|(es|en)\|(l|c|a)$/.exec(String(texto || ''));
  return m ? { si: m[1] === 'si', kids: m[2] === 'k', en: m[3] === 'en', de: m[4] } : null;
}
const PREGUNTA = { es: ['¿Quieres un libro cada lunes, aquí mismo? Los primeros 28 días son gratis.', 'Sí, cada lunes'], en: ['Would you like a book every Monday, right here? The first 28 days are free.', 'Yes, every Monday'],
  esk: ['¿Quieren un cuento cada lunes, aquí mismo? Los primeros 28 días son gratis.', 'Sí, cada lunes'], enk: ['Would you like a story every Monday, right here? The first 28 days are free.', 'Yes, every Monday'] };
/** La misma pregunta para un número de Estados Unidos, donde Meta no entrega el mensaje del lunes: por correo, con su botón al formulario. */
export function porCorreo(kids, en) {
  const [t, b] = en ? ['Would you like a ' + (kids ? 'story' : 'book') + ' every Monday? In the US it comes by email. The first 28 days are free.', kids ? 'Send it to us' : 'Send it to me']
    : [(kids ? '¿Quieren un cuento' : '¿Quieres un libro') + ' cada lunes? En Estados Unidos ' + (kids ? 'les' : 'te') + ' llega por correo. Los primeros 28 días son gratis.', kids ? 'Que nos llegue' : 'Que me llegue'];
  return conLiga('', t, b, 'https://triggui.com/' + (en ? 'en/' : '') + (kids ? 'kids/' : '') + '?utm_source=whatsapp&utm_medium=correo#form');
}
/** La pregunta, con «Otro libro» a un lado; a quien ya tuvo sus 28 días, cómo seguir; o null si la hoja dice que no toca: ya le llega, dijo que no, o se le preguntó hace menos de una semana. Si la hoja no contesta, tampoco se pregunta. */
async function preguntaSiQuiere(tel, kids, en) {
  const q = await puente({ tipo: 'ofrece', tel });
  if (q.ok && q.datos.tuvo === true) return yaTuvo(en, kids);
  if (!q.ok || q.datos.preguntar !== true) return null;
  if (q.datos.eeuu || esEEUU(tel)) return porCorreo(kids, en);
  const l = en ? 'en' : 'es', v = l + (kids ? 'k' : ''), d = await losDelLunes(), otro = quedanHoy(tel) ? await unoDe(kids ? d.melodia_kids : d.melodia, tel) : '';
  return conBotones(PREGUNTA[v][0], [[['tgs', 'si', kids ? 'k' : 'a', l, noCuesta(tel) ? 'a' : 'c'].join('|'), PREGUNTA[v][1]], otro && [['tg2', 'tarjeta', kids ? 'k' : 'a', otro, l, 0, 0, '', 'q'].join('|'), OTRO[v]]].filter(Boolean));
}

/** «Sí, quiero uno cada lunes», el mensaje ya escrito de triggui.com/si y de triggui.com/yes; o lo mismo, con sus palabras: { lang, kids (undefined si no dice), liga: si es el mensaje tal cual }. null si escribió otra cosa:
 *  «sí» y «cada lunes», solos, contestan una pregunta (diceSiONo). */
export function pideCadaLunes(texto) {
  const t = soloLetras(texto), liga = Object.values(CADA_LUNES).some((x) => soloLetras(x) === t);
  let m = /^(?:hola )?(?:si )?(?:quiero|queremos|quisiera|me gustaria|nos gustaria|mandame|mandenme|mandenos)(?: recibir)? (uno|un libro|un cuento) (?:cada lunes|todos los lunes|los lunes)(?: (?:por favor|porfa|gracias))?$/.exec(t);
  if (m) return { lang: 'es', kids: m[1] === 'uno' ? undefined : m[1] === 'un cuento', liga };
  m = /^(?:hi |hello )?(?:yes )?(?:(?:i|we) want |(?:i|we) would like |(?:i|we) d like |send me |send us )?(?:to get )?(one|a book|a story) every monday(?: please)?$/.exec(t);
  return m ? { lang: 'en', kids: m[1] === 'one' ? undefined : m[1] === 'a story', liga } : null;
}
/** Ya decidió: queda en la hoja y en la misma respuesta recibe el primero, ya abierto. Si ya le llegaban, o hace un rato se le abrió uno, solo se le confirma. A un número de Estados Unidos, su libro y, medio minuto después, por correo. */
async function apuntarYAbrir(tel, id, q, nombre) {
  const u = ultimos.get(tel) || {}, en = q.lang === 'en', pide = q.kids === undefined ? !!u.kids : q.kids, reciente = Date.now() - (u.t || 0) < UN_DIA;
  const [r] = await Promise.all([puente({ tipo: 'apunta', tel, wamid: id, nombre, perfil: pide ? 'kids' : 'adultos', lang: q.lang, de: noCuesta(tel) ? 'a' : q.liga ? 'k' : 'c' }), libroDeLaSemana(pide), escribiendo(id)]);
  if (r.error === 'eeuu' && !reciente && !pidioDeMas(tel)) return contestarSuLibro(tel, id, q.lang, pide, null, '', { luego: async () => porCorreo(pide, en) });
  const kids = r.ok ? (r.datos || {}).perfil === 'kids' : pide, libro = r.ok && !r.datos.ya && !reciente ? await libroDeLaSemana(kids) : null;
  if (!libro) return quedaApuntado(tel, id, r, en, pide);
  return contestarSuLibro(tel, id, q.lang, kids, libro, textoListo(r.datos, en, true), { regalo: 'si', luego: (l) => loQueTambien(tel, l, kids, en) });
}

/** Tocó «Sí, cada lunes»: queda en la hoja y se le dice hasta cuándo es gratis. */
async function apuntar(tel, id, s, nombre) {
  const [r] = await Promise.all([puente({ tipo: 'apunta', tel, wamid: id, nombre, perfil: s.kids ? 'kids' : 'adultos', lang: s.en ? 'en' : 'es', de: s.de }), escribiendo(id)]);
  return quedaApuntado(tel, id, r, s.en, s.kids);
}
async function quedaApuntado(tel, id, r, en, kids) {
  if (!r.ok && !r.definitivo) return REINTENTAR;   // no se confirma lo que no quedó en la hoja: Meta repite el aviso
  if (yaAtendido(id)) return;
  marcarAtendido(id);
  if (r.error === 'eeuu') { if (await mandar(tel, porCorreo(kids, en))) await cuentaDelMes(1, tel); return; }
  if (!r.ok && r.error !== 'ya_tuvo') { console.error('wa: un «Sí, cada lunes» que la hoja no pudo anotar (' + r.error + '); le llega a Badir en su app'); return; }
  const m = r.ok ? conTexto(textoListo(Object.assign({ perfil: kids ? 'kids' : 'adultos' }, r.datos), en)) : yaTuvo(en, kids);
  if (await mandar(tel, m)) await cuentaDelMes(1, tel);
}
/** «Listo. Cada lunes te abro un libro aquí, gratis hasta el 1 de febrero.» A quien ya le llegaba (paga, o Badir lo dejó fijo), sin fecha. abierto: la misma respuesta trae el primero. */
export function textoListo(d, en, abierto) {
  const kids = d.perfil === 'kids', fecha = FECHA(d.hasta, en);
  return en ? 'Done. ' + (abierto ? 'I opened the first one for you, and every Monday I open another one here' : 'Every Monday I open a ' + (kids ? 'story' : 'book') + ' for you here') + (fecha ? '. Free until ' + fecha + ', no payment details' : '') + '.\n\nTo change something or stop, write SETTINGS.'
    : 'Listo. ' + (abierto ? (kids ? 'Les abrí el primero, y cada lunes les abro otro aquí' : 'Te abrí el primero, y cada lunes te abro otro aquí') : 'Cada lunes ' + (kids ? 'les abro un cuento' : 'te abro un libro') + ' aquí') + (fecha ? '. Es gratis hasta el ' + fecha + ', sin datos de pago' : '') + '.\n\nPara cambiar algo o dejarlos, escribe AJUSTES.';
}
/** Ya tuvo sus 28 días gratis: el plan que los trae, y su botón, que abre el pago de ese plan (triggui.com/seguir, en api/pagar.js). Los precios son los de fuente/textos.mjs (la prueba los compara). */
export function yaTuvo(en, kids) {
  return en ? conLiga('', 'Your 28 free days are over. With the Complete plan you keep getting ' + (kids ? 'a story' : 'a book') + ' here every Monday, and two a week in your email: $149 MXN a month (about US$8).', 'Keep them coming', 'https://triggui.com/en/' + (kids ? 'kids/' : '') + 'seguir')
    : conLiga('', 'Tus 28 días gratis ya pasaron. Con el plan Completo ' + (kids ? 'les sigue llegando un cuento' : 'te sigue llegando un libro') + ' aquí cada lunes, y dos a la semana en tu correo: $149 MXN al mes.', kids ? 'Queremos seguir' : 'Quiero seguir', 'https://triggui.com/' + (kids ? 'kids/' : '') + 'seguir');
}

const SIN_PREGUNTA = 'sin pregunta';
/** Contestó escribiendo «sí» o «no», en lugar de tocar el botón: { valor, lang }, o null. Solo la palabra sola; si de verdad se le preguntó lo sabe la hoja. «Ok» no cuenta: puede ser de otra plática. */
export function diceSiONo(texto) {
  const t = soloLetras(texto);
  if (/^(?:si+|si (?:quiero|queremos|por favor|porfa|gracias|claro|me gustaria|me interesa|cada lunes)|(?:si )?(?:quiero|queremos) uno cada lunes|cada lunes|claro(?: que si)?|por supuesto)$/.test(t)) return { valor: 'si', lang: 'es' };
  if (/^(?:yes|yeah|yep|sure|of course|yes (?:please|i do|we do|every monday)|every monday)$/.test(t)) return { valor: 'si', lang: 'en' };
  if (/^(?:no|no gracias|no quiero|no queremos|por ahora no|ahorita no|ya no)$/.test(t)) return { valor: 'no', lang: 'es' };
  return /^(?:nope|no thanks|no thank you|not now)$/.test(t) ? { valor: 'no', lang: 'en' } : null;
}
async function contestarSiONo(tel, id, dijo, nombre) {
  const u = ultimos.get(tel) || {}, en = dijo.valor === 'no' && dijo.lang === 'es' && u.lang === 'en' ? true : dijo.lang === 'en', r = await puente({ tipo: 'respuesta', tel, valor: dijo.valor, wamid: id, nombre, perfil: u.kids ? 'kids' : 'adultos', lang: en ? 'en' : 'es', de: noCuesta(tel) ? 'a' : 'c' });
  if (!r.ok && r.definitivo && r.error !== 'ya_tuvo') return SIN_PREGUNTA;   // nadie le preguntó: lo que escribió es para Badir
  if (dijo.valor === 'si' || !r.ok) return quedaApuntado(tel, id, r, en, !!u.kids);
  if (yaAtendido(id)) return;
  marcarAtendido(id);
  const m = Number((r.datos || {}).filas) > 0 ? seFue(en, r.datos) : conTexto(en ? "That's fine. Whenever you want a book, write «I want my book»." : 'Está bien. Cuando quieras un libro, escribe «Quiero mi libro».');
  if (await mandar(tel, m)) await cuentaDelMes(1, tel);
}

/** Llegó de un anuncio o de una publicación: en la hoja queda de cuál, y lo que se le conteste no cuenta para el tope. No hace esperar a nadie. */
function anotarAnuncio(tel, id, r) {
  if (r.source_type === 'ad') deAnuncio.set(tel, Date.now());
  deFondo(() => puente({ tipo: 'anuncio', tel, wamid: id, anuncio: r.source_id, titulo: r.headline, clic: r.ctwa_clid }));
}

// ─────────────── las puertas del lunes (C1030) ───────────────

const ESPIRAL = APP + 'lunes/espiral/';
const CUANTOS = { es: { 2: 'dos', 3: 'tres', 4: 'cuatro' }, en: { 2: 'two', 3: 'three', 4: 'four' } };

// «tp1|ánimo|puerta|regalo|slug|cuál de sus cuatro lunes»: la arma puMensaje_ del Apps Script. Ánimo: 1, con poca energía; 2, con la cabeza
// revuelta; 3, con ganas. En inglés trae «|en» y en Kids «|k», al final: se contesta con sus palabras, sus libros y sus frases, que están en puertas.json (`en`, `kids` y
// `kids.en`; las de cada pregunta, adentro de ella).
export function leerPuerta(texto) {
  const m = /^tp1\|([123])\|([a-z0-9-]{2,30})\|(frase|melodia|reto)\|([a-z0-9-]{1,90})\|([1-4])(\|en)?(\|k)?$/.exec(String(texto || ''));
  return m ? { animo: Number(m[1]), puerta: m[2], regalo: m[3], slug: m[4], cual: Number(m[5]), en: !!m[6], kids: !!m[7] } : null;
}
// Lo de cada quien en puertas.json: su versión de una pregunta.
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
    if (await mandar(tel, conTexto(yaLeToco(p.en, p.kids)))) marcarAtendido(id);
    return;
  }
  const libro = suyo || await libroDeLaSemana(p.kids);
  if (!libro) { console.error('wa: la puerta sin catálogo'); return; }
  // Un toque, y el libro ya está abierto: lo que Triggui contesta a cómo llegó, su primera página y un botón (C1090). En su cuarto lunes, después, su Espiral.
  if (!await mandarUna(tel, armarPagina(p, libro, j))) return;
  marcarAtendido(id);
  const camino = p.cual === 4 && Array.isArray(d.camino) ? d.camino.slice(-4) : [];
  if (camino.length < 2 || !camino.every((x) => /^[123]$/.test(String(x && x.a)))) return;
  await espera(1800);
  const [dibujo, invita] = await laEspiral(camino, d, j, p.en, p.kids);
  if (await mandar(tel, dibujo) && invita) { await espera(1200); await mandar(tel, invita); }
}

// ─────────────── te abrí un libro (C1090) ───────────────

// «tp2|página|regalo|slug», con «|en» y «|k»: los botones del libro cerrado que salió del 27 al 29 de diciembre de 2026 («Al principio», «A la mitad», «Casi al final»). Ya no salen, pero en el
// teléfono de alguien siguen: contestan con la primera página, con el color de la parte que tocó.
export function leerLugar(texto) {
  const m = /^tp2\|([1-4])\|(frase|melodia|reto|quiero)\|([a-z0-9-]{1,90})(\|en)?(\|k)?$/.exec(String(texto || ''));
  return m ? { hoja: Number(m[1]), regalo: m[2], slug: m[3], en: !!m[4], kids: !!m[5] } : null;
}
// La hora de México: de 5 a 12, de 12 a 19 y la noche. Lo que Triggui contesta a cada ánimo cambia con ella, como en la app (`horas` en puertas.json).
const franja = (cuando) => { const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour: 'numeric', hourCycle: 'h23' }).format(cuando)); return h >= 5 && h < 12 ? 'm' : h >= 12 && h < 19 ? 't' : 'n'; };
export const ecoDe = (puerta, animo, cuando) => limpia((((puerta || {}).horas || {})[franja(cuando || new Date())] || [])[animo - 1] || ((puerta || {}).ecos || [])[animo - 1], 120);

// La primera página de su libro, dibujada por api/hoja.js, y un solo botón: la app se abre ahí mismo y el scroll pasa las que siguen. No dice cuál libro es: se descubre al final. Son las mismas
// palabras en el lunes, el correo, la liga que se manda a un amigo y la app. Si Meta no acepta la imagen, el botón solo; si tampoco, la liga escrita.
const DICE = { es: ['Te abrí un libro.', 'Pasa la página'], en: ['I opened a book for you.', 'Turn the page'], esk: ['Te abrí un cuento.', 'Pasa la página'], enk: ['I opened a story for you.', 'Turn the page'] };
export function armarPagina(p, libro, j, cuando) {
  const en = !!p.en, kids = !!p.kids, hoja = p.hoja || 2, l = en ? 'en' : 'es', [dice, boton] = DICE[l + (kids ? 'k' : '')], eco = p.puerta ? ecoDe(suPregunta(j, p.puerta, en, kids), p.animo, cuando) : '', quiere = p.regalo === 'quiero';
  const imagen = 'https://triggui.com/api/hoja?b=' + libro._slug + '&p=' + hoja + (en ? '&i=en' : '') + (kids ? '&k=1' : '') + '&v=3', cuerpo = p.cuerpo || (eco ? eco + ' ' : '') + dice;
  const url = APP + (kids ? 'kids/' : '') + '?libro=' + libro._slug + '&hoja=' + hoja + '&de=whatsapp&lang=' + l + '&utm_source=whatsapp&utm_medium=sala&utm_content=' + (quiere || p.regalo === 'perfil' || p.regalo === 'si' ? p.regalo : 'pagina');
  const formas = [conLiga(imagen, cuerpo, boton, url), conLiga('', cuerpo, boton, url)];
  // A quien lo pide se le dice, chiquito y abajo, cómo le llegan los que siguen (hasta 60 letras, regla de Meta).
  if (quiere) for (const x of formas) x.interactive.footer = { text: (en ? 'Free for 28 days in your email: triggui.com/en' : '28 días gratis en tu correo: triggui.com') + (kids ? '/kids' : '') };
  return [...formas, conTexto(cuerpo + '\n' + url, true)];
}
// Un lugar del libro cerrado de antes. Cada uno se contesta una vez: lo recuerda la hoja, que también lleva la cuenta del mes. Si la hoja no contesta, su página sale igual.
async function abrirAhi(tel, id, p, contexto) {
  if (p.regalo === 'quiero') { const libro = await libroPorSlug(p.slug, p.kids); return libro ? contestarSuLibro(tel, id, p.en ? 'en' : 'es', p.kids, libro) : undefined; }
  const [nota, libro] = await Promise.all([puente({ tipo: 'hoja', tel, wamid: contexto, toque: id, hoja: p.hoja, slug: p.slug }), libroPorSlug(p.slug, p.kids), escribiendo(id)]);
  const d = nota.ok ? nota.datos : {};
  if (d.repetido) { marcarAtendido(id); return; }
  if (d.tope || yaAtendido(id)) return;
  if (!libro) { console.error('wa: la página sin catálogo'); return; }
  if (await mandarUna(tel, armarPagina(p, libro))) marcarAtendido(id);
}

// El segundo toque a la misma pregunta: no le dice cuál es, para no contarle el final.
export const yaLeToco = (en, kids) => en ? 'One per Monday: today\'s is already open, right above.\n\nNext Monday I\'ll open another one.'
  : 'Uno por lunes: el de hoy ya está abierto, aquí arriba.\n\nEl próximo lunes ' + (kids ? 'les' : 'te') + ' abro otro.';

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

// El libro de esta semana: el primero de contenido_manual.json, que es el que lee el correo; con kids, el primero de Kids.
export async function libroDeLaSemana(kids) {
  const url = RAW + (kids ? 'contenido_kids.json' : 'contenido_manual.json');
  let c = cache.get(url);
  if (!c || Date.now() - c.t > CACHE_MS) c = await cargarCatalogo(url);
  const libro = c && c.libros[0];
  return (libro && /^[a-z0-9-]{1,120}$/.test(String(libro._slug || ''))) ? libro : null;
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
  if (d.tuvo && d.estado === 'nada') return yaTuvo(d.lang === 'en', d.perfil === 'kids');
  const en = d.lang === 'en', kids = d.perfil === 'kids', fecha = FECHA(d.hasta, en);
  const dice = {
    lunes: en ? 'Every week a book reaches you here' + (kids ? ' to read with your kids' : '') + (fecha ? ', free until ' + fecha : '') + '. What would you like to change?'
      : 'Cada semana te llega aquí un libro' + (kids ? ' para leer con tus niños' : '') + (fecha ? ', gratis hasta el ' + fecha : '') + '. ¿Qué quieres cambiar?',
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
const seFue = (en, d) => conBotones(en
  ? 'Done: nothing else will reach you on WhatsApp. Thanks for reading with Triggui 💛' + ((d || {}).correo ? '\n\nYour email stays the same. If you want to stop it too, the link is at the end of any email.' : '')
  : 'Listo: por WhatsApp ya no te llega nada más. Gracias por leer con Triggui 💛' + ((d || {}).correo ? '\n\nTu correo sigue igual. Si también lo quieres dejar, la liga está al final de cualquier correo.' : ''),
[ajuste('volver', en, en ? '↩️ It was a mistake' : '↩️ Fue sin querer')]);
async function darDeBaja(tel, id, palabra, motivo) {
  const en = palabra === 'stop';
  const r = await puente({ tipo: 'baja', tel, motivo: motivo || 'BAJA' });
  if (r.ok) {
    marcarAtendido(id);
    await mandar(tel, seFue(en, r.datos));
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
    if (d.perfil === 'kids' || d.perfil === 'adultos') await mandarUna(tel, mensajePerfil(d));
    return;
  }
  if (!r.definitivo) {
    console.error('wa: un cambio de perfil no se pudo anotar (' + r.error + '); Meta reintentará el aviso');
    return REINTENTAR;
  }
  marcarAtendido(id);
}

// La confirmación del cambio, en el idioma de la persona, y con ella el de esta semana de su perfil nuevo, ya abierto, como todo lo
// que manda Triggui desde el 29 de diciembre de 2026: su primera página y «Pasa la página», sin decir cuál es. Si el Apps Script no lo
// encontró, el texto solo.
const suSlug = (d) => (/^https:\/\/app\.triggui\.com\/(?:kids\/)?t\/([a-z0-9-]{1,120})\//.exec(String((d || {}).liga || '')) || [])[1] || '';
export function mensajePerfil(d) {
  const slug = suSlug(d), cuerpo = textoPerfil(d);
  return slug ? armarPagina({ regalo: 'perfil', en: d.lang === 'en', kids: d.perfil === 'kids', cuerpo }, { _slug: slug }) : [conTexto(cuerpo)];
}

export function textoPerfil(d) {
  const en = d && d.lang === 'en', kids = d && d.perfil === 'kids', abierto = suSlug(d) ? '. ' + DICE[(en ? 'en' : 'es') + (kids ? 'k' : '')][0] : '';
  if (en) {
    return (kids ? 'Done, you are now on Triggui Kids' + (abierto || ': from now on your books are to read with your kids.') : 'Done, you are back on Triggui for adults' + (abierto || '.')) +
      '\n\n' + (kids ? 'To switch back, write «adults».' : 'For Triggui Kids, write «kids».');
  }
  return (kids ? 'Listo, ya están en Triggui Kids' + (abierto || ': desde ahora tus libros son para leer con tus niños.') : 'Listo, volviste a Triggui para adultos' + (abierto || '.')) +
    '\n\n' + (kids ? 'Para volver, escribe «adultos».' : 'Para Triggui Kids, escribe «kids».');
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
  return libro || (kids ? null : deLaApp(slug));
}
// Un libro que está en la app y no en contenido_manual.json (el que lee el correo): sale del catálogo ligero de la app, con sus videos, que van aparte (triggui-app, scripts/catalogo.mjs).
async function deLaApp(slug) {
  const url = APP + 'catalogo.json', c = cache.get(url), l = c && Date.now() - c.t < CACHE_MS ? c : await cargarCatalogo(url), libro = l && l.libros.find((b) => b && b._slug === slug);
  if (!libro) return null;
  let v = cache.get(APP + 'videos.json');
  if (!v || Date.now() - v.t > CACHE_MS) try { const r = await fetch(APP + 'videos.json', { signal: AbortSignal.timeout(4000) }); v = { t: Date.now(), j: r.ok ? await r.json() : {} }; cache.set(APP + 'videos.json', v); } catch { v = { j: {} }; }
  return Object.assign({}, libro, { _video: { candidatos: (v.j[slug] || []).map(([id, pie, pie_en, titulo, canal, min]) => ({ id, pie, pie_en, titulo, canal, dur: (min || 0) * 60 })) } });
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
