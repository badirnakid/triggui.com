// 🏗️ prueba-sitio.mjs · La portada, Kids y el aviso, en español y en inglés (22 de diciembre de 2026): que lo publicado salga de la
// fuente, que las dos lenguas digan lo mismo, que cada promesa sea la de los planes y que ninguna palabra vieja regrese.
// Uso: node scripts/prueba-sitio.mjs      (sin navegador; las del chat y los anchos, en prueba-chat.cjs)
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTOS, PLANES, WHATSAPP, MI_PLAN } from '../fuente/textos.mjs';
import { LEGAL } from '../fuente/legal.mjs';
import { pideSuLibro, armarPagina } from '../api/wa.js'; import { muestra } from '../fuente/muestra.mjs';
import vm from 'node:vm';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8');
let n = 0; const ok = (t) => { n++; console.log('✔ ' + t); };
const PAG = { 'adultos es': 'index.html', 'adultos en': 'en/index.html', 'kids es': 'kids/index.html', 'kids en': 'en/kids/index.html' }, LEG = { es: 'privacy.html', en: 'en/privacy.html' }, LUN = ['firma/index.html', 'en/signature/index.html', 'calendario/index.html', 'en/calendar/index.html'], RUTA = new Set(JSON.parse(readFileSync(join(R, 'vercel.json'), 'utf8')).rewrites.map((x) => x.source));
const visible = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const r = spawnSync('node', [join(R, 'scripts/construye.mjs'), '--revisa'], { encoding: 'utf8' });
assert.equal(r.status, 0, r.stderr); ok('las doce páginas son exactamente las que salen de la fuente');

// Las dos lenguas, con las mismas piezas
const forma = (x) => Array.isArray(x) ? x.map(forma) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, forma(x[k])])) : typeof x;
// 🖋️ La casa (C1142): los dibujitos, con una sola tinta; el botón que importa, blanco en todas las páginas; el color lo pone el libro.
const sinMarca = (x) => JSON.parse(JSON.stringify(x).replace(/\uFE0F/g, '')), DIBUJITO = /(?!\u{1F60D})[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2702-\u270F\u2728\u2744\u2B00-\u2BFF\u231A-\u23FF]/gu;
{ const fuera = new Set(), rango = (css) => { const m = /font-family:'Tinta'[^}]*unicode-range:([^}]+)\}/.exec(css); assert.ok(m, 'falta la letra de los dibujitos'); return m[1].split(',').map((r) => r.replace('U+', '').split('-').map((x) => parseInt(x, 16))); };
  const R1 = rango(lee('/sitio.css')), R2 = rango(lee('/letra/letra.css')); assert.deepEqual(R1, R2, 'la letra de los dibujitos no es la misma en sitio.css y en letra/letra.css');
  const paginas = [...Object.values(PAG), '/gracias.html', '/firma/index.html', '/calendario/index.html', '/en/signature/index.html', '/en/calendar/index.html', '/trigguift/index.html', '/en/trigguift/index.html'], ve = (x) => { for (const e of x.match(DIBUJITO) || []) if (!R1.some(([a, b = a]) => e.codePointAt(0) >= a && e.codePointAt(0) <= b)) fuera.add(e); };
  for (const p of paginas) { const h = lee(p); assert.ok(!/\uFE0F/.test(h), p + ': un dibujito pide salir a color'); ve(h); } ve(lee('muestra.json')); assert.deepEqual([...fuera], [], 'dibujitos sin su tinta: corre python3 scripts/tinta.py');
  const css = lee('/sitio.css') + lee('/trigguift/gift.css'); assert.deepEqual([...css.matchAll(/([^{}\n]*\.bt-p[^{}]*)\{[^}]*background:([^;}]+)/g)].map((m) => [m[1].trim(), m[2]]), [['.bt-p', 'var(--boton)']], 'el botón que importa es uno solo');
  ok('los dibujitos, con una sola tinta y sin faltar uno; el botón que importa es el mismo en todas las páginas'); }
for (const c of ['adultos', 'kids']) assert.deepEqual(forma(TEXTOS[c].es), forma(TEXTOS[c].en), c + ': una lengua trae piezas que la otra no');
assert.deepEqual(forma(LEGAL.es), forma(LEGAL.en)); ok('español e inglés traen las mismas piezas, en la portada, en Kids y en el aviso');

// Tu Espiral abre sin clave desde el 29 de diciembre de 2026: ninguna página manda a la puerta de los miembros (/mi/). Kids lleva a la de la familia; las páginas en inglés abren la app en inglés; y el pie no lleva un año que caduque.
{ const T8 = { 'index.html': 'adultos es', 'en/index.html': 'adultos en', 'kids/index.html': 'kids es', 'en/kids/index.html': 'kids en', 'privacy.html': 'adultos es', 'en/privacy.html': 'adultos en', 'trigguift/index.html': 'adultos es', 'en/trigguift/index.html': 'adultos en', ...Object.fromEntries(LUN.map((f) => [f, 'adultos ' + (f.startsWith('en/') ? 'en' : 'es')])) }, SU = { 'adultos es': '', 'adultos en': '?lang=en', 'kids es': '?de=kids', 'kids en': '?de=kids&lang=en' };
  for (const [f, q] of Object.entries(T8)) { const s = lee(f), T = TEXTOS[q.split(' ')[0]][q.split(' ')[1]], suyas = [...s.matchAll(/href="(https:\/\/app\.triggui\.com\/espiral\/[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&')); assert.ok(suyas.length >= 2 && suyas.every((u) => u === 'https://app.triggui.com/espiral/' + SU[q]), f + ': su Espiral, ' + suyas.join(' ')); assert.ok(s.includes('>' + T.espiral_a + '<small>' + T.espiral_menu + '</small></a>'), f + ': el menú dice qué hay en su Espiral');
    if (/ en$/.test(q)) assert.deepEqual([...s.replace(/<a class="volver"[^>]*>/g, '').matchAll(/href="https:\/\/app\.triggui\.com\/(?:kids\/?)?"/g)].map((m) => m[0]), [], f + ': la app se abre en inglés'); }   // «Volver», dentro de la app, regresa a como estaba
  for (const f of [...Object.keys(T8), '404.html', 'gracias.html', 'perfil.html', 'idioma.html', 'entendido.html']) { const s = lee(f); assert.ok(!/app\.triggui\.com\/mi\b|clave de miembro<|member key</.test(s), f + ' manda a la puerta de la clave'); assert.ok(!/© ?20\d\d/.test(s), f + ': el año caduca'); }
  assert.ok(/<meta name="robots" content="noindex/.test(lee('in.html')), 'la herramienta interna no sale en Google'); ok('Tu Espiral, sin clave desde las doce páginas y la de gracias; en inglés, todo sigue en inglés; y ningún año que caduque'); }

for (const [quien, f] of Object.entries(PAG)) {
  const [cat, lang] = quien.split(' '), s = lee(f), T = TEXTOS[cat][lang], marca = cat + '-' + lang;
  assert.equal((s.match(/<h1[ >]/g) || []).length, 1, f + ': un solo título principal');
  assert.ok(s.includes(`<html lang="${lang}">`) && s.includes('<title>' + T.titulo + '</title>'), f + ': idioma y título');
  const planes = s.slice(s.indexOf('id="planes"'), s.indexOf('class="planes-pie"'));
  assert.deepEqual([...planes.matchAll(/<p class="plan-precio"><b>(\$[\d,]+)<\/b>/g)].map((m) => m[1]), ['$129', '$149', '$1,490'], f + ': los tres precios');
  assert.deepEqual([...planes.matchAll(/href="(https:\/\/buy\.stripe\.com\/\w+)\?client_reference_id=([a-z-]+)&amp;utm_content=([a-z-]+)&amp;locale=([\w-]+)"/g)].map((m) => m.slice(1)), PLANES.map((p) => [p.liga, marca, marca, lang === 'en' ? 'en' : 'es-419']), f + ': cada plan con su liga de pago, marcada dos veces y en su idioma');
  assert.deepEqual([...planes.matchAll(/data-plan="(\w+)" data-valor="(\d+)"/g)].map((m) => [m[1], Number(m[2])]), PLANES.map((p) => [p.evento + (cat === 'kids' ? '_kids' : ''), p.valor]), f + ': lo que se le cuenta a Analytics');
  assert.deepEqual([...planes.matchAll(/<\/b>([^<]+)<\/p>/g)].map((m) => m[1].replace(/\u00a0/g, ' ')), PLANES.map((p) => (p.id === 'anual' ? T.anio : T.mes) + (lang === 'en' ? ', about US$' + p.usd : '')), f + ': en inglés, con su equivalente en dólares'); assert.equal(/You pay in your own currency\./.test(s.replace(/\u00a0/g, ' ')), lang === 'en', f + ': y que paga en su moneda');
  assert.ok(s.includes(MI_PLAN), f + ': dónde se cancela');
  for (const c of ['trampa', 'nombre', 'correo', 'pais', 'tel']) assert.ok(s.includes(`data-c="${c}"`), f + ': falta el campo ' + c);
  assert.ok(new RegExp(`<form class="alta" id="alta" data-alta="${cat}"`).test(s) && /class="alta-estado" role="status"/.test(s), f + ': el alta');
  assert.ok(!/<img(?![^>]*\balt=)/.test(s), f + ': una imagen sin su texto');
  const og = /property="og:image" content="https:\/\/triggui\.com\/(og\/[\w-]+\.jpg)"/.exec(s); assert.ok(og && existsSync(join(R, og[1])), f + ': falta su imagen para compartir');
  for (const j of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(j[1]);
  const D = JSON.parse(/<script type="application\/json" id="tg-datos">([\s\S]*?)<\/script>/.exec(s)[1]); assert.equal(D.lang + D.cat, lang + cat);
}
ok('las cuatro: un título, tres planes con su precio, su liga y su marca, el alta completa y su imagen para compartir');

// Toda liga de casa lleva a algo que existe
const ids = (s) => new Set([...s.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])), archivo = (p) => (p.endsWith('/') ? p.slice(1) + 'index.html' : p.slice(1) + '.html');
for (const f of [...Object.values(PAG), ...Object.values(LEG), ...LUN]) for (const m of lee(f).matchAll(/href="((?:https:\/\/triggui\.com)?(?:\/|#)[^"]*)"/g)) {
  const [p, h] = m[1].replace('https://triggui.com', '').split('#'), dest = p === '' ? f : /\.\w+$/.test(p) ? p.slice(1) : archivo(p);
  assert.ok(existsSync(join(R, dest)) || RUTA.has(p), `${f}: ${m[1]} no existe`); if (h) assert.ok(ids(lee(dest)).has(h), `${f}: ${m[1]} no cae en ningún lado`);
}
ok('cada liga de casa lleva a una página, y a un lugar de ella, que existe');

// La voz: lo que ya no se dice, en ningún idioma
const NUNCA = /sin tarjeta|no card\b|señales|cuando menos lo esperas|cronobiolog|chronobiolog|mensual (básico|completo)|anual pro|monthly (basic|complete)|annual pro|edici[oó]n viva|living edition|chispa|activar|activamos|\busted(es)?\b|testimonio|Laura M\.|Carlos R\.|Ana G\.|Jorge M\.|agencia de crecimiento|info@trestme\.com|—|–/i;
const CIUDAD = /\b(CDMX|Ciudad de México|Monterrey|Guadalajara|Puebla|Querétaro|Mexico City)\b/;
const sinLibros = (h) => h.replace(/<div class="riel" id="riel">[\s\S]*?<\/section>/, '');   // las tarjetas dicen lo que dice cada libro: en «El Alquimista» sí hay señales
// 28 de diciembre de 2026, dos decisiones de Badir: ni duda ni exagera (12:30), y ninguna condición, reclamo o prisa (12:49). «Si no, dejamos de escribirte» se queda: contesta qué pasa al terminar la prueba, que es lo que la persona pregunta. En los avisos legales, lo mismo. La misma regla: scripts/prueba-wa.mjs y triggui-app/scripts/test-voz.mjs.
const DUDA = /\bno s[eé] si (te|les|lo|la|esto|est[aá]s)\b|\bno (quiero|queremos|quisiera) (ser|molestar|abrumar|insistir|quitarte)\b|\bperd[oó]n(a|ar|en)? (por|que|la)\b|\bdisculpa|\blamentamos\b|\blo sentimos\b|\bojal[aá] (te|les)\b|\besper(o|amos) que (te|les) (guste|sirva)|\b(te|los) extra[ñn]a(mos|ba)|\bsigues ah[ií]\b|\bno te vayas\b|\bqu[eé] (pena|l[aá]stima)\b|\bdejo de escribirte\b|\bno te molesto\b|\bcan't tell if\b|\bnot sure if\b|\bdon't want to (be|bother)\b|\bsorry\b|\bapologi[sz]e|\bhope you (like|enjoy)\b|\bmiss you\b|\bsad to see you\b|\bincre[ií]bles?\b|\bespectacular|\brevolucionari[oa]|\bcambiar[aá] tu vida|\bte va a cambiar la vida|\bgarantizad[oa]|\bamazing\b|\bincredible\b|\blife-changing\b|\bchange your life\b/i,
  PRESION = /\bsi no (me |nos |lo |la )?(contest|respond|toc[ao]|elig|abre|abren|dices|dicen)|\bno (me |nos |lo |la )?(has|han) (contestado|abierto|tocado|le[ií]do|respondido)|\bllevas (\S+ ){0,3}sin\b|\bhace (\S+ ){0,3}que no\b|(?<![\wáéíóúñ])[uú]ltim[ao] (oportunidad|aviso|llamada)|\bno te (lo |la |los |las )?(vayas a )?(pierdas|perder)\b|\bvas a perder\b|\bdate prisa\b|\bap[uú]rate\b|\bs[oó]lo por hoy\b|\bantes de que (se acabe|sea tarde)|\bde lo contrario\b|\btienes que (contestar|responder|elegir|decidir)|\bif you don'?t (answer|reply|respond|tap|choose)|\byou haven'?t (answered|opened|replied|read|tapped)|\blast (chance|call)\b|\bfinal notice\b|\bdon'?t miss\b|\bhurry up\b|\bonly today\b|\bbefore it'?s too late|\bor else\b/i;
for (const f of [...Object.values(PAG), ...Object.values(LEG), ...LUN, '404.html', 'gracias.html']) { const v = visible(sinLibros(lee(f))), m = DUDA.exec(v) || (!Object.values(LEG).includes(f) && PRESION.exec(v)); assert.ok(!m, `${f}: duda, exagera o presiona: «${m && v.slice(Math.max(0, m.index - 40), m.index + 50)}»`); }
for (const f of [...Object.values(PAG), ...LUN]) { const v = visible(sinLibros(lee(f))), m = NUNCA.exec(v); assert.ok(!m, `${f}: dice «${m && v.slice(Math.max(0, m.index - 30), m.index + 40)}»`); assert.ok(!CIUDAD.test(v), f + ': nombra una ciudad'); }
for (const f of Object.values(LEG)) { const v = visible(lee(f)).replace(/info@trestme\.com/g, ''), m = NUNCA.exec(v); assert.ok(!m, `${f}: dice «${m && m[0]}»`); assert.equal((v.match(/Puebla/g) || []).length, 1, f + ': el domicilio de quien responde, una vez'); }
ok('ninguna palabra que ya no se usa, ninguna que dude, exagere o presione, ninguna raya larga y ninguna ciudad (solo el domicilio que pide la ley, en el aviso)');

// 📖 El teléfono de la portada: el mensaje es, palabra por palabra, el que manda el robot (api/wa.js, armarPagina) y el de la plantilla de Meta, con la misma imagen; adentro, las páginas de cada libro, con los colores,
// el orden y la letra de la app. Con triggui-app al lado (TRIGGUI_APP=<carpeta>), además: los doce de aquí son los que están allá.
const M = JSON.parse(lee('muestra.json')), P = (await import('node:module')).createRequire(import.meta.url)('../piezas.js'), dibuja = await import('../api/_hoja.js').catch(() => null), APP = process.env.TRIGGUI_APP;
const plano = (h) => visible(h).replace(/9:41/g, '').replace(/[\s\u00a0]+/g, ' ').trim(), sinAmp = (t) => t.replace(/&amp;/g, '&');
let ctx = null; if (APP) { ctx = vm.createContext({}); vm.runInContext(readFileSync(join(APP, 'apps-script/Triggui Puertas.js'), 'utf8') + '\n' + readFileSync(join(APP, 'apps-script/Triggui Apuntados.js'), 'utf8') + ';this.def = typeof paDefiniciones_ === "function" ? paDefiniciones_() : [];', ctx); }
for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) {
  const en = lang === 'en', kids = cat === 'kids', D = TEXTOS[cat][lang].demo, L = M[cat][lang], casa = lee(PAG[cat + ' ' + lang]), datos = JSON.parse(/id="tg-datos">([\s\S]*?)<\/script>/.exec(casa)[1]); assert.equal(L.length, 12); assert.deepEqual(datos.paginas, sinMarca(L)); assert.ok(casa.includes(P.mensaje(L[0], D)), 'el mensaje de la portada');
  for (const b of L) { const donde = `${cat} ${lang} ${b.s}`, [real] = armarPagina({ en, kids }, { _slug: b.s }), i = real.interactive, mio = P.mensaje(b, D); assert.equal(plano(mio), `${i.body.text} ${D.pie} ${i.action.parameters.display_text}`, donde); assert.equal(sinAmp(/<img src="([^"]+)"/.exec(mio)[1]), i.header.image.link, donde); assert.ok(!plano(mio).includes(b.t), donde + ': el mensaje no dice cuál es');
    const x = P.libro(b, { ...D, portada: 'Portada de' }), hojas = [...x.matchAll(/<section class="tl-p" style="--f:(#\w{6});--t:(#\w{6});z-index:(\d);--r:#\w{6};--s:#\w{6}"><i aria-hidden="true">([^<]+)<\/i><p class="(\w*)"(?: style="font-size:[\d.]+cqw")?>([\s\S]*?)<\/p><b aria-hidden="true">(\d)<\/b><\/section>/g)]; assert.equal(hojas.length, b.p.length, donde); assert.equal((x.match(/tl-paso/g) || []).length, b.p.length + 1);
    hojas.forEach((h, n) => { assert.equal(h[6].replace(/ <br>/g, '\n').replace(/<\/?mark>/g, '*'), b.p[n].replace(/&/g, '&amp;'), donde); assert.ok(b.p[n].split('\n').every((r) => r.trim() && !/ /.test(r)), donde + ': cada renglón, en su línea'); assert.deepEqual([h[4], +h[7]], [sinMarca(b.d[n]), n + 1]); if (dibuja) assert.deepEqual([h[1], h[2]], dibuja.acomoda(b.c[dibuja.orden(b.c, 1, b.p.length)[n]]), donde + ': su color'); });
    { const asoma = [...x.matchAll(/--r:(#\w{6});--s:(#\w{6})"/g)], papel = (b.h || ['#F4EFE4'])[0]; assert.deepEqual(asoma.map((y) => y[2]), hojas.map((h, n) => (hojas[n + 1] || [, papel])[1]), donde + ': en la puntita se asoma la que sigue'); assert.ok(asoma.every((y, n) => y[1] !== hojas[n][1]), donde + ': el revés de la hoja se distingue'); }
    const fin = x.slice(x.indexOf('tl-fin')); assert.ok(fin.includes(b.i) && plano(fin).includes(b.t) && fin.includes('href="#form"') && fin.includes('class="tl-otro"'), donde + ': la portada, al final'); assert.ok(!x.slice(0, x.indexOf('tl-fin')).includes(b.t), donde + ': antes no se dice cuál es'); assert.ok(/<mark>/.test(fin), donde + ': la frase del final va marcada'); }
  if (ctx) { const d = ctx.def.filter((y) => y.cat === cat && y.idioma === lang && y.uso === 'pagina')[0]; assert.ok(d, 'la plantilla del lunes'); assert.deepEqual([d.cuerpo, d.pie, d.toque], [D.dice, D.pie, D.boton], `${cat} ${lang}: no es la plantilla`); }
}
if (APP) assert.deepEqual(M, muestra(join(APP, 'public')), 'muestra.json no es la de la app: node scripts/construye.mjs --paginas <triggui-app>/public');
ok('el teléfono dice, palabra por palabra, lo del WhatsApp del lunes, y abre cada libro con las páginas y los colores de la app' + (APP ? '' : ' (sin TRIGGUI_APP no se comparó con la app)') + (dibuja ? '' : ' (sin npm install no se compararon los colores)'));

for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) { const T = TEXTOS[cat][lang], q = pideSuLibro(T.wa_texto); assert.deepEqual([q.lang, q.kids], [lang, cat === 'kids'], `«${T.wa_texto}» no se entiende en WhatsApp`); assert.ok(lee(PAG[cat + ' ' + lang]).includes(WHATSAPP.liga + '?text=' + encodeURIComponent(T.wa_texto))); }
ok('«Quiero mi libro», «I want my book», «Queremos un cuento» y «We want a story» se contestan solos en WhatsApp');
console.log(`Todo en verde: ${n} pruebas.`);
