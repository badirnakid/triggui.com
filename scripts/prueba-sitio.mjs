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
import { pideSuLibro, seguir, armarPieza, armarCerrado, armarHoja, leerLugar, yaLeToco } from '../api/wa.js';
import vm from 'node:vm';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8');
let n = 0; const ok = (t) => { n++; console.log('✔ ' + t); };
const PAG = { 'adultos es': 'index.html', 'adultos en': 'en/index.html', 'kids es': 'kids/index.html', 'kids en': 'en/kids/index.html' }, LEG = { es: 'privacy.html', en: 'en/privacy.html' };
const visible = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const r = spawnSync('node', [join(R, 'scripts/construye.mjs'), '--revisa'], { encoding: 'utf8' });
assert.equal(r.status, 0, r.stderr); ok('las ocho páginas son exactamente las que salen de la fuente');

// Las dos lenguas, con las mismas piezas
const forma = (x) => Array.isArray(x) ? x.map(forma) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, forma(x[k])])) : typeof x;
for (const c of ['adultos', 'kids']) assert.deepEqual(forma(TEXTOS[c].es), forma(TEXTOS[c].en), c + ': una lengua trae piezas que la otra no');
assert.deepEqual(forma(LEGAL.es), forma(LEGAL.en)); ok('español e inglés traen las mismas piezas, en la portada, en Kids y en el aviso');

for (const [quien, f] of Object.entries(PAG)) {
  const [cat, lang] = quien.split(' '), s = lee(f), T = TEXTOS[cat][lang], marca = cat + '-' + lang;
  assert.equal((s.match(/<h1[ >]/g) || []).length, 1, f + ': un solo título principal');
  assert.ok(s.includes(`<html lang="${lang}">`) && s.includes('<title>' + T.titulo + '</title>'), f + ': idioma y título');
  const planes = s.slice(s.indexOf('id="planes"'), s.indexOf('class="planes-pie"'));
  assert.deepEqual([...planes.matchAll(/<p class="plan-precio"><b>(\$[\d,]+)<\/b>/g)].map((m) => m[1]), ['$129', '$149', '$1,490'], f + ': los tres precios');
  assert.deepEqual([...planes.matchAll(/href="(https:\/\/buy\.stripe\.com\/\w+)\?client_reference_id=([a-z-]+)&amp;utm_content=([a-z-]+)&amp;locale=([\w-]+)"/g)].map((m) => m.slice(1)), PLANES.map((p) => [p.liga, marca, marca, lang === 'en' ? 'en' : 'es-419']), f + ': cada plan con su liga de pago, marcada dos veces y en su idioma');
  assert.deepEqual([...planes.matchAll(/data-plan="(\w+)" data-valor="(\d+)"/g)].map((m) => [m[1], Number(m[2])]), PLANES.map((p) => [p.evento + (cat === 'kids' ? '_kids' : ''), p.valor]), f + ': lo que se le cuenta a Analytics');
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
for (const f of [...Object.values(PAG), ...Object.values(LEG)]) for (const m of lee(f).matchAll(/href="((?:https:\/\/triggui\.com)?(?:\/|#)[^"]*)"/g)) {
  const [p, h] = m[1].replace('https://triggui.com', '').split('#'), dest = p === '' ? f : /\.\w+$/.test(p) ? p.slice(1) : archivo(p);
  assert.ok(existsSync(join(R, dest)), `${f}: ${m[1]} no existe`); if (h) assert.ok(ids(lee(dest)).has(h), `${f}: ${m[1]} no cae en ningún lado`);
}
ok('cada liga de casa lleva a una página, y a un lugar de ella, que existe');

// La voz: lo que ya no se dice, en ningún idioma
const NUNCA = /sin tarjeta|no card\b|señales|cuando menos lo esperas|cronobiolog|chronobiolog|mensual (básico|completo)|anual pro|monthly (basic|complete)|annual pro|edici[oó]n viva|living edition|chispa|activar|activamos|\busted(es)?\b|testimonio|Laura M\.|Carlos R\.|Ana G\.|Jorge M\.|agencia de crecimiento|info@trestme\.com|—|–/i;
const CIUDAD = /\b(CDMX|Ciudad de México|Monterrey|Guadalajara|Puebla|Querétaro|Mexico City)\b/;
const sinLibros = (h) => h.replace(/<div class="riel" id="riel">[\s\S]*?<\/section>/, '');   // las tarjetas dicen lo que dice cada libro: en «El Alquimista» sí hay señales
// 28 de diciembre de 2026, dos decisiones de Badir: ni duda ni exagera (12:30), y ninguna condición, reclamo o prisa (12:49). «Si no, dejamos de escribirte» se queda: contesta qué pasa al terminar la prueba, que es lo que la persona pregunta. En los avisos legales, lo mismo. La misma regla: scripts/prueba-wa.mjs y triggui-app/scripts/test-voz.mjs.
const DUDA = /\bno s[eé] si (te|les|lo|la|esto|est[aá]s)\b|\bno (quiero|queremos|quisiera) (ser|molestar|abrumar|insistir|quitarte)\b|\bperd[oó]n(a|ar|en)? (por|que|la)\b|\bdisculpa|\blamentamos\b|\blo sentimos\b|\bojal[aá] (te|les)\b|\besper(o|amos) que (te|les) (guste|sirva)|\b(te|los) extra[ñn]a(mos|ba)|\bsigues ah[ií]\b|\bno te vayas\b|\bqu[eé] (pena|l[aá]stima)\b|\bdejo de escribirte\b|\bno te molesto\b|\bcan't tell if\b|\bnot sure if\b|\bdon't want to (be|bother)\b|\bsorry\b|\bapologi[sz]e|\bhope you (like|enjoy)\b|\bmiss you\b|\bsad to see you\b|\bincre[ií]bles?\b|\bespectacular|\brevolucionari[oa]|\bcambiar[aá] tu vida|\bte va a cambiar la vida|\bgarantizad[oa]|\bamazing\b|\bincredible\b|\blife-changing\b|\bchange your life\b/i,
  PRESION = /\bsi no (me |nos |lo |la )?(contest|respond|toc[ao]|elig|abre|abren|dices|dicen)|\bno (me |nos |lo |la )?(has|han) (contestado|abierto|tocado|le[ií]do|respondido)|\bllevas (\S+ ){0,3}sin\b|\bhace (\S+ ){0,3}que no\b|(?<![\wáéíóúñ])[uú]ltim[ao] (oportunidad|aviso|llamada)|\bno te (lo |la |los |las )?(vayas a )?(pierdas|perder)\b|\bvas a perder\b|\bdate prisa\b|\bap[uú]rate\b|\bs[oó]lo por hoy\b|\bantes de que (se acabe|sea tarde)|\bde lo contrario\b|\btienes que (contestar|responder|elegir|decidir)|\bif you don'?t (answer|reply|respond|tap|choose)|\byou haven'?t (answered|opened|replied|read|tapped)|\blast (chance|call)\b|\bfinal notice\b|\bdon'?t miss\b|\bhurry up\b|\bonly today\b|\bbefore it'?s too late|\bor else\b/i;
for (const f of [...Object.values(PAG), ...Object.values(LEG), '404.html', 'gracias.html']) { const v = visible(sinLibros(lee(f))), m = DUDA.exec(v) || (!Object.values(LEG).includes(f) && PRESION.exec(v)); assert.ok(!m, `${f}: duda, exagera o presiona: «${m && v.slice(Math.max(0, m.index - 40), m.index + 50)}»`); }
for (const [quien, f] of Object.entries(PAG)) { const v = visible(sinLibros(lee(f))), m = NUNCA.exec(v); assert.ok(!m, `${f}: dice «${m && v.slice(Math.max(0, m.index - 30), m.index + 40)}»`); assert.ok(!CIUDAD.test(v), f + ': nombra una ciudad'); }
for (const f of Object.values(LEG)) { const v = visible(lee(f)).replace(/info@trestme\.com/g, ''), m = NUNCA.exec(v); assert.ok(!m, `${f}: dice «${m && m[0]}»`); assert.equal((v.match(/Puebla/g) || []).length, 1, f + ': el domicilio de quien responde, una vez'); }
ok('ninguna palabra que ya no se usa, ninguna que dude, exagere o presione, ninguna raya larga y ninguna ciudad (solo el domicilio que pide la ley, en el aviso)');

// El chat de la portada dice lo mismo que el de WhatsApp (api/wa.js), con el mismo libro
const V = JSON.parse(lee('libros.json')), P = (await import('node:module')).createRequire(import.meta.url)('../piezas.js');
globalThis.fetch = async () => ({ ok: true });
for (const [cat, c] of [['adultos', 'a'], ['kids', 'k']]) for (const lang of ['es', 'en']) {
  const l = V[cat].libros[0], v = l[lang], es = l.es, en = l.en, D = TEXTOS[cat][lang].demo, lista = JSON.parse(/id="tg-datos">([\s\S]*?)<\/script>/.exec(lee(PAG[cat + ' ' + lang]))[1]).toques;
  const crudo = { _slug: l.slug, titulo: es.titulo, titulo_en: en.titulo, autor: l.autor, tarjeta_en: {}, frases: es.frases, frases_en: en.frases, frases_og: ['', '', es.mas.video, es.mas.libro], frases_og_en: ['', '', en.mas.video, en.mas.libro],
    _musica: { candidatos: es.melodia ? [{ cancion: es.melodia.cancion, artista: es.melodia.artista, preview: 'x', pie: es.melodia.pie, pie_en: en.melodia.pie }] : [] }, _video: { candidatos: es.video ? [{ id: 'x', titulo: es.video.titulo, canal: es.video.canal, dur: es.video.minutos * 60, pie: es.video.pie, pie_en: en.video.pie }] : [] } };
  const limpio = (h) => visible(h.replace(/<br>/g, ' ')).replace(/9:4[12]( ✓✓)?/g, '').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim(), llano = (t) => t.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  for (const accion of ['tarjeta', 'melodia', ...(es.video ? ['video'] : []), 'libro']) {
    const p = { accion, cat: c, slug: l.slug, lang, m: 0, v: 0, vistas: '', de: 'l' }, real = seguir(p, crudo).interactive, mio = P.sigue(l, lang, accion, [accion], D, lista);
    assert.equal(limpio(mio), llano(real.body.text) + ' ' + real.action.buttons.map((b) => b.reply.title).join(' '), `${cat} ${lang} ${accion}: lo que sigue no es lo del chat`);
    if (accion !== 'tarjeta') { const [pieza] = await armarPieza(p, crudo), i = pieza.interactive, texto = limpio(P.pieza(l, lang, accion, D, TEXTOS[cat][lang])); assert.ok(texto.replace(/ · |, /g, ' ').startsWith(llano(i.body.text).replace(/ · |, /g, ' ')), `${cat} ${lang} ${accion}: «${texto}» no es «${llano(i.body.text)}»`); }
  }
}
ok('el chat de la portada contesta, palabra por palabra y con los mismos botones, lo que contesta el de WhatsApp');

// 🚪 La pregunta de la semana: la misma que manda el WhatsApp (la plantilla de Meta) y la misma respuesta del robot, en las doce, con todos sus libros, para adultos y para Kids
// y en los dos idiomas. Con triggui-app al lado (TRIGGUI_APP=<carpeta>), además: la copia de aquí es la que está allá y el mensaje es el de la plantilla.
for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) {
  const en = lang === 'en', kids = cat === 'kids', copia = 'preguntas' + (kids ? '-kids' : '') + (en ? '-en' : '') + '.json', S = JSON.parse(lee(copia)), D = TEXTOS[cat][lang].demo, plano = (h) => visible(h.replace(/<br>/g, ' ')).replace(/9:4[12]( ✓✓)?/g, '').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim(), llano = (t) => t.replace(/\*/g, '').replace(/\s+/g, ' ').trim(), claves = Object.keys(S.puertas);
  const suyo = (x) => { const y = en ? { en: x } : x; return kids ? { kids: y } : y; }, version = (k) => { const x = kids ? j.puertas[k].kids : j.puertas[k]; return en ? x.en : x; };
  const j = { puertas: Object.fromEntries(claves.map((k) => [k, suyo({ pregunta: S.puertas[k][0], toques: S.puertas[k][1], ecos: S.puertas[k][2] })])), ...suyo({ libros: Object.fromEntries(Object.entries(S.libros).map(([a, l]) => [a, l.map((b) => [b[0], 0, ...(b[4].startsWith('lunes/') ? ['og0'] : [])])])) }) };
  assert.ok(claves.length >= 12);
  const deVerdad = process.env.TRIGGUI_APP ? JSON.parse(readFileSync(join(process.env.TRIGGUI_APP, 'public', kids ? 'catalogo-kids.json' : 'catalogo.json'), 'utf8')).libros : null, NUEVE_42 = new Date('2026-12-28T09:42:00-06:00');
  for (const k of claves) for (const a of [1, 2, 3]) for (const b of S.libros[a]) { const q = { k, q: S.puertas[k][0], t: S.puertas[k][1], e: S.puertas[k][2] }, r = deVerdad && deVerdad.find((x) => x._slug === b[0]), pesa = (h) => ['', 'uno', 'dos', 'tres', 'cuatro'].map((w, n) => (!n || h.includes(n) ? w : 'soledad')).slice(1), donde = `${cat} ${lang} ${k} ${a} ${b[0]}`; if (deVerdad) assert.ok(r, donde + ': no está en el catálogo');
    // el libro, con sus palabras de verdad: de ellas sale dónde se puede abrir
    const l = { _slug: b[0], titulo: en ? 'En español' : b[1], titulo_en: en ? b[1] : 'In English', autor: b[2], frases: ['Uno.', 'Dos.', 'Tres.', 'Cuatro.'], frases_en: ['One.', 'Two.', 'Three.', 'Four.'], tarjeta_en: {}, colores: ['#112233', '#223344', '#334455', '#445566'], palabras: r ? r.palabras : pesa(b[5] || [1, 2, 3, 4]), palabras_en: r ? r.palabras_en : pesa(b[5] || [1, 2, 3, 4]) };
    const [real] = armarCerrado({ puerta: k, animo: a, regalo: 'frase', en, kids }, l, j, NUEVE_42), i = real.interactive, mio = P.cerrado(q, a, b, D), suyas = i.action.buttons.map((x) => leerLugar(x.reply.id).hoja), mias = [...mio.matchAll(/data-accion="h(\d)"/g)].map((x) => +x[1]);
    assert.equal(plano(mio), llano(i.body.text) + ' ' + i.action.buttons.map((x) => x.reply.title).join(' '), donde + ': no es lo que contesta el robot'); assert.deepEqual(mias, suyas, donde + ': no se abre en los mismos lugares'); assert.ok(mio.includes(`src="${i.header.image.link.replace(/&/g, '&amp;')}"`), donde + ': no es su imagen'); assert.equal(plano(P.unoPorLunes(b, D)), llano(yaLeToco(l, en, kids)));
    for (const h of mias) { const [x] = await armarHoja({ hoja: h, regalo: 'frase', slug: b[0], en, kids }, l), y = x.interactive, hoja = P.suHoja(b, h, D), u = new URL(/href="([^"]+)/.exec(hoja)[1].replace(/&amp;/g, '&')), v = new URL(y.action.parameters.url); assert.equal(plano(hoja), llano(y.body.text) + ' ' + y.action.parameters.display_text, donde + ' ' + h); assert.ok(hoja.includes(`src="${y.header.image.link.replace(/&/g, '&amp;')}"`), donde + ' ' + h + ': no es su imagen'); assert.deepEqual([u.origin + u.pathname, ...['libro', 'hoja', 'lang'].map((n) => u.searchParams.get(n)), u.searchParams.get('de')], [v.origin + v.pathname, ...['libro', 'hoja', 'lang'].map((n) => v.searchParams.get(n)), 'sitio'], donde + ' ' + h + ': no lleva a la misma página'); if (en) assert.ok(!/[¿¡áéíóúñ]/.test((plano(hoja) + plano(mio)).replaceAll(b[2], '').replaceAll(b[1], '')), 'español en la página en inglés: ' + plano(hoja)); } }
  const casa = JSON.parse(/id="tg-datos">([\s\S]*?)<\/script>/.exec(lee(PAG[cat + ' ' + lang]))[1]); assert.equal(casa.pregunta.k, S.calendario[0].puerta); assert.equal(casa.pregunta.q, S.puertas[casa.pregunta.k][0]); assert.ok(lee(PAG[cat + ' ' + lang]).includes(`https://app.triggui.com/lunes/${kids ? 'kids/' : ''}${casa.pregunta.k}.jpg`));
  const APP = process.env.TRIGGUI_APP; if (!APP) continue;
  assert.equal(lee(copia), readFileSync(join(APP, 'public', copia.replace('preguntas', 'puertas-sitio')), 'utf8'), copia + ' no es la de la app: node scripts/construye.mjs --preguntas <triggui-app>/public/puertas-sitio.json');
  const x = vm.createContext({}); vm.runInContext(readFileSync(join(APP, 'apps-script/Triggui Puertas.js'), 'utf8') + ';this.def = puDefinicion_;', x);
  for (const k of claves) { const d = x.def(k, version(k), lang, kids), mio = plano(P.pregunta({ k, q: S.puertas[k][0], t: S.puertas[k][1], e: S.puertas[k][2] }, D)); assert.equal(mio.replace(' ' + D.mas, ''), llano(en ? d.cuerpo.replace('Hi, {{1}}!', 'Hi!') : d.cuerpo.replace('{{1}}', 'Hola')) + ' ' + d.pie + ' ' + d.toques.join(' '), cat + ' ' + k + ': no es la plantilla'); assert.ok(existsSync(join(APP, 'public/lunes', kids ? 'kids' : '', k + '.jpg'))); }
  for (const l of Object.values(S.libros)) for (const b of l) assert.ok(existsSync(join(APP, 'public', b[4])) && existsSync(join(APP, 'public', kids ? 'kids' : '', 't', b[0], en ? 'en/index.html' : 'index.html')), b[0] + ': sin imagen o sin página');
}
ok('la pregunta de la portada y la de Kids, y sus respuestas, son palabra por palabra las de WhatsApp' + (process.env.TRIGGUI_APP ? '' : ' (sin TRIGGUI_APP no se comparó con la app)'));

for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) { const T = TEXTOS[cat][lang], q = pideSuLibro(T.wa_texto); assert.deepEqual([q.lang, q.kids], [lang, cat === 'kids'], `«${T.wa_texto}» no se entiende en WhatsApp`); assert.ok(lee(PAG[cat + ' ' + lang]).includes(WHATSAPP.liga + '?text=' + encodeURIComponent(T.wa_texto))); }
ok('«Quiero mi libro», «I want my book», «Queremos un cuento» y «We want a story» se contestan solos en WhatsApp');
console.log(`Todo en verde: ${n} pruebas.`);
