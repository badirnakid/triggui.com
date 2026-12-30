/* 🎁 Trigguift: todas sus palabras, en español y en inglés, y cómo se acomodan (22 de diciembre de 2026, encargo de Badir de las 8:51).
 * La voz es la de «La voz de Triggui». La cabecera, el pie, los botones y las preguntas son los de la portada y de Kids
 * (plantilla.mjs, sitio.css y sitio.js); lo suyo es la caja que se abre, el papel picado y las seis ideas (trigguift/gift.css y gift.js).
 * Todavía no hay catálogo: aquí se dan ideas y el regalo se arma por WhatsApp. Por eso no hay precios, existencias ni tiempos.
 * Las imágenes son ilustraciones nuestras y la página lo dice. */
import { TEXTOS, WHATSAPP, APP, REDES } from './textos.mjs';
import { cabecera, pie, RUTAS, EN_LA_APP } from './plantilla.mjs';
import { pegado } from './renglon.mjs';
import { readFileSync } from 'node:fs';

const PICADO = readFileSync(new URL('./picado.svg', import.meta.url), 'utf8').trim();   // el papel picado: una bandera con un libro abierto, repetida en dos hilos

/* clave, color del mosaico, imagen de la pieza y libro (su slug en la app) */
export const IDEAS = [
  { id: 'pausa', tono: 'rosa', pieza: 'taza', libro: 'el-poder-del-ahora' }, { id: 'suena', tono: 'cempa', pieza: 'alebrije', libro: 'frida-para-apasionados' },
  { id: 'planea', tono: 'turq', pieza: 'barro', libro: 'el-obstaculo-es-el-camino' }, { id: 'empieza', tono: 'azul', pieza: 'cobre', libro: 'grit' },
  { id: 'cuida', tono: 'papel', pieza: 'tela', libro: 'the-last-lecture' }, { id: 'tiene', tono: 'naranja', pieza: 'vidrio', libro: 'goodbye-things' }
];

export const REGALO = {
  es: {
    titulo: 'Trigguift · Un regalo que abre un libro',
    descripcion: 'Una pieza hecha a mano en México y un libro, elegidos para esa persona. Nos cuentas para quién es y lo armamos contigo, por WhatsApp.',
    og_alt: 'Una caja de regalo abierta: salen un alebrije y un libro', chip: 'Trigguift, el regalo de Triggui',
    h1: 'Un regalo que abre un libro.', sub: 'Una pieza hecha a mano en México y un libro, elegidos para esa persona. Nos cuentas para quién\u00a0es y lo armamos contigo.',
    cta: 'Quiero hacer un regalo', cta_corto: 'Quiero regalar', wa_texto: 'Quiero hacer un regalo', ideas_a: 'Ver ideas', bajo_cta: 'Por WhatsApp, al 55 3239 4017.',
    nav: [['#ideas', 'Ideas', 'Seis, para empezar'], ['#como', 'Así funciona', 'En tres pasos'], ['/', 'Para ti', 'Triggui para adultos'], ['/kids/', 'Kids', 'Un cuento que abre un libro']],
    abre: 'Abrir el regalo', toca: 'Toca el regalo', otra: 'Toca otra vez y sale otra idea',
    como_h: 'Así funciona', como: [['Nos cuentas para quién es', 'Qué le gusta, qué celebra y para cuándo lo quieres. Por WhatsApp.'], ['Elegimos la pieza y el libro', 'Te decimos cuáles y cuánto cuesta. Si algo no te convence, lo cambiamos.'], ['Lo recibe y lo abre', 'La pieza se queda a la vista. El libro, a la mano.']],
    ideas_h: '¿Para quién es?', ideas_p: 'Seis ideas para empezar. No es un catálogo: cada regalo se arma contigo.', para: 'Para quien ', quiero: 'Quiero uno así', conoce: 'Conocer el libro', de: ', de ',
    ideas: {
      pausa: { q: 'necesita una pausa', pieza: 'Una taza pintada a mano', libro: 'El poder del ahora', autor: 'Eckhart Tolle', dato: 'Cada trazo es de pincel: no hay dos iguales.', alt: 'Ilustración de una taza pintada a mano con flores azules' },
      suena: { q: 'sueña en grande', pieza: 'Un alebrije', libro: 'Frida para apasionados', autor: 'Allan Percy', dato: 'Un animal que no existe, pintado punto por punto.', alt: 'Ilustración de un alebrije con astas, orejas de hoja y cola rayada' },
      planea: { q: 'va tres pasos adelante', pieza: 'Una vasija de barro negro', libro: 'El obstáculo es el camino', autor: 'Ryan Holiday', dato: 'Su negro no es pintura: sale del horno.', alt: 'Ilustración de una vasija de barro negro pulido con flores mate' },
      empieza: { q: 'acaba de empezar algo', pieza: 'Una jarra de cobre', libro: 'Grit', autor: 'Angela Duckworth', dato: 'Toma su forma a golpes de martillo. El libro habla de insistir.', alt: 'Ilustración de una jarra de cobre martillado' },
      cuida: { q: 'cuida de todos', pieza: 'Un textil de telar', libro: 'La última lección', autor: 'Randy Pausch', dato: 'Se teje hilo por hilo. El libro habla de lo que dejamos en los demás.', alt: 'Ilustración de un textil de telar doblado, con franjas de colores y flecos' },
      tiene: { q: 'ya lo tiene todo', pieza: 'Un vaso de vidrio soplado', libro: 'Goodbye, Things', autor: 'Fumio Sasaki', dato: 'El libro habla de vivir con menos. El vaso sí se lo puede quedar.', alt: 'Ilustración de un vaso de vidrio soplado con el borde azul' }
    },
    y: ' y ', abre_c: '«', cierra_c: '»', wa_idea: 'Quiero un regalo para alguien que {q}: {p} y «{l}».',
    libros_h: 'La pieza se ve todos los días. El libro espera su momento.', libros_p: 'Cada libro trae su tarjeta, su melodía y su video: treinta segundos que dan ganas de abrirlo.', abrir: 'Abrir el libro', tarjeta: 'La tarjeta de ', antes: 'Anteriores', despues: 'Siguientes',
    varios_h: '¿Son varios regalos?', varios_p: 'Para tu equipo, tus clientes o los invitados de una boda. Dinos cuántos son y para cuándo.', varios_a: 'Quiero varios', wa_varios: 'Quiero cotizar varios regalos',
    preguntas_h: 'Antes de escribirnos', preguntas: [
      ['¿Cuánto cuesta?', 'Depende de la pieza y del libro. Te decimos el precio completo antes de que pagues.'],
      ['¿Cuándo llega?', 'Depende de la pieza. Te damos la fecha junto con el precio.'],
      ['¿Puedo elegir yo el libro?', 'Sí. Dinos el título y buscamos la pieza que le va.'],
      ['¿La pieza será como la imagen?', 'Las imágenes de esta página son ilustraciones, y lo hecho a mano cambia de una pieza a otra. Antes de confirmar te mandamos foto de la tuya.']],
    familia_h: 'También en Triggui', familia: [
      { t: 'Triggui, para ti', p: 'Una señal para mejorar tu ánimo. Un libro cada lunes y otro cada jueves.', ligas: [['/', 'Conocer Triggui', 'familia_adultos']] },
      { t: 'Triggui Kids', p: 'Un cuento que abre un libro. Para leer en voz alta con niños de 3 a 8 años.', ligas: [['/kids/', 'Conocer Kids', 'familia_kids']] },
      { t: 'La app', p: 'Es gratis. Un toque y se abre un libro: pasas sus páginas y al final sale cuál es.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web, 'En el navegador', 'app_web']] }],
    final_h: ['Hoy, un regalo.', 'Mañana, un libro abierto.'], final_wa: 'O escribe «Quiero hacer un regalo» a nuestro WhatsApp:'
  },
  en: {
    titulo: 'Trigguift · A gift that opens a book',
    descripcion: 'A piece made by hand in Mexico and a book, chosen for that person. Tell us who it is for and we put it together with you, on WhatsApp.',
    og_alt: 'An open gift box: an alebrije and a book come out', chip: 'Trigguift, the gift from Triggui',
    h1: 'A gift that opens a book.', sub: 'A piece made by hand in Mexico and a book, chosen for that person. Tell us who it is for and we put it together with you.',
    cta: 'I want to give a gift', cta_corto: 'I want to give one', wa_texto: 'I want to give a gift', ideas_a: 'See ideas', bajo_cta: 'On WhatsApp, at +52 55 3239 4017.',
    nav: [['#ideas', 'Ideas', 'Six, to get started'], ['#como', 'How it works', 'In three steps'], ['/en/', 'For you', 'Triggui for adults'], ['/en/kids/', 'Kids', 'A story that opens a book']],
    abre: 'Open the gift', toca: 'Tap the gift', otra: 'Tap again for another idea',
    como_h: 'How it works', como: [['You tell us who it is for', 'What they like, what they are celebrating and when you need it. On WhatsApp.'], ['We choose the piece and the book', 'We tell you which ones and how much. If something is not right, we change it.'], ['They get it and open it', 'The piece stays in sight. The book, within reach.']],
    ideas_h: 'Who is it for?', ideas_p: 'Six ideas to get started. It is not a catalog: we put each gift together with you.', para: 'For someone who ', quiero: 'I want one like this', conoce: 'Meet the book', de: ' by ',
    ideas: {
      pausa: { q: 'needs a pause', pieza: 'A hand-painted cup', libro: 'The Power of Now', autor: 'Eckhart Tolle', dato: 'Every line is brushwork: no two are alike.', alt: 'Illustration of a hand-painted cup with blue flowers' },
      suena: { q: 'dreams big', pieza: 'An alebrije', libro: 'Frida for the Passionate', autor: 'Allan Percy', dato: 'An animal that does not exist, painted dot by dot.', alt: 'Illustration of an alebrije with antlers, leaf-shaped ears and a striped tail' },
      planea: { q: 'is three steps ahead', pieza: 'A black clay vessel', libro: 'The Obstacle Is the Way', autor: 'Ryan Holiday', dato: 'The black is not paint: it comes from the kiln.', alt: 'Illustration of a polished black clay vessel with matte flowers' },
      empieza: { q: 'just started something', pieza: 'A copper jug', libro: 'Grit', autor: 'Angela Duckworth', dato: 'It takes shape one hammer blow at a time. The book is about not giving up.', alt: 'Illustration of a hammered copper jug' },
      cuida: { q: 'takes care of everyone', pieza: 'A loom-woven textile', libro: 'The Last Lecture', autor: 'Randy Pausch', dato: 'It is woven thread by thread. The book is about what we leave in others.', alt: 'Illustration of a folded loom-woven textile with colored bands and fringe' },
      tiene: { q: 'already has everything', pieza: 'A blown-glass tumbler', libro: 'Goodbye, Things', autor: 'Fumio Sasaki', dato: 'The book is about living with less. The glass, they can keep.', alt: 'Illustration of a blown-glass tumbler with a blue rim' }
    },
    y: ' and ', abre_c: '“', cierra_c: '”', wa_idea: 'I want a gift for someone who {q}: {p} and “{l}”.',
    libros_h: 'The piece is seen every day. The book waits for its moment.', libros_p: 'Every book comes with its card, its melody and its video: thirty seconds that make you want to open it.', abrir: 'Open the book', tarjeta: 'The card for ', antes: 'Previous', despues: 'Next',
    varios_h: 'More than one gift?', varios_p: 'For your team, your clients or the guests at a wedding. Tell us how many and by when.', varios_a: 'I want several', wa_varios: 'I would like a quote for several gifts',
    preguntas_h: 'Before you write', preguntas: [
      ['How much is it?', 'It depends on the piece and the book. We tell you the full price before you pay.'],
      ['When does it arrive?', 'It depends on the piece. We give you the date together with the price.'],
      ['Can I choose the book?', 'Yes. Tell us the title and we look for the piece that suits it.'],
      ['Will the piece look like the picture?', 'The pictures on this page are illustrations, and handmade things change from one piece to the next. Before you confirm, we send you a photo of yours.']],
    familia_h: 'Also in Triggui', familia: [
      { t: 'Triggui, for you', p: 'A signal to lift your mood. One book every Monday and another every Thursday.', ligas: [['/en/', 'Meet Triggui', 'familia_adultos']] },
      { t: 'Triggui Kids', p: 'A story that opens a book. To read out loud with kids from 3 to 8.', ligas: [['/en/kids/', 'Meet Kids', 'familia_kids']] },
      { t: 'The app', p: 'It is free. One tap and a book opens: you turn its pages, and at the end you find out which one it is.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web + '?lang=en', 'In your browser', 'app_web']] }],
    final_h: ['Today, a gift.', 'Tomorrow, an open book.'], final_wa: 'Or write “I want to give a gift” to our WhatsApp:'
  }
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (t) => esc(WHATSAPP.liga + '?text=' + encodeURIComponent(t));
const fuera = (u) => (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '');
const minus = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const IMG = '/trigguift/img/', GA = 'G-ZKG8ZNSB35';
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.11.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.07-.12-.27-.2-.57-.34M12.05 21.79a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.8 9.8 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z"/></svg>';
const foto = (n, a = 620, b = 1000) => `src="${IMG}${n}-${b}.webp" srcset="${IMG}${n}-${a}.webp ${a}w, ${IMG}${n}-${b}.webp ${b}w"`;

/** Una página entera, en su idioma. */
export function regalo(lang) {
  const G = REGALO[lang], T = { ...TEXTOS.adultos[lang], nav: G.nav, cta: G.cta, cta_corto: G.cta_corto }, sitio = 'https://triggui.com', url = sitio + RUTAS.gift[lang], og = `${sitio}/og/gift-${lang}.jpg`;
  const app = (slug) => `${APP.web}t/${slug}/${lang === 'en' ? 'en/' : ''}`, dice = (i) => G.abre_c + i.libro + G.cierra_c;
  const boton = (clase, texto, dicho, e) => `<a class="bt ${clase}" href="${wa(dicho)}" target="_blank" rel="noopener" data-e="${e}">${WA}${esc(texto)}</a>`;
  const aWhatsApp = (h) => h.replace(/href="#form"/g, `href="${wa(G.wa_texto)}" target="_blank" rel="noopener"`);
  const datos = [
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': sitio + '/#org', name: 'Triggui', url: sitio + '/', logo: sitio + '/favicon-180.png', image: og, description: TEXTOS.adultos[lang].descripcion, sameAs: REDES, parentOrganization: { '@type': 'Organization', name: 'Trestme', url: 'https://trestme.com/' } },
    { '@context': 'https://schema.org', '@type': 'Service', name: 'Trigguift', url, description: G.descripcion, provider: { '@id': sitio + '/#org' }, areaServed: 'MX' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: G.preguntas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ];
  const capa = (n, mas = '') => `<img class="g-c g-c-${n}" ${foto(n === 'idea' ? 'idea-suena' : 'caja-' + n)} sizes="(max-width:860px) 100vw, 640px" width="1000" height="1160" alt=""${mas}/>`;
  const idea = ({ id, tono, pieza, libro }) => { const i = G.ideas[id]; return `<article class="g-idea g-${tono}"><img ${foto(pieza, 560, 880)} sizes="(max-width:640px) 80vw, 460px" width="880" height="880" alt="${esc(i.alt)}" loading="lazy" decoding="async"/><div><h3>${esc(G.para + i.q)}</h3><p>${esc(i.pieza + G.y + dice(i) + G.de + i.autor)}.</p><p class="g-dato">${esc(i.dato)}</p><div class="g-ligas"><a class="bt g-bt" href="${wa(G.wa_idea.replace('{q}', i.q).replace('{p}', minus(i.pieza)).replace('{l}', i.libro))}" target="_blank" rel="noopener" data-e="gift_${id}">${esc(G.quiero)}</a><a class="g-liga" href="${app(libro)}" target="_blank" rel="noopener" data-e="gift_libro_${id}">${esc(G.conoce)}</a></div></div></article>`; };
  const flecha = (n, t, d) => `<button type="button" data-mueve="${n}" aria-label="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(G.titulo)}</title>
<meta name="description" content="${esc(G.descripcion)}"/>
<script>document.documentElement.className='js';${EN_LA_APP()}</script>
<link rel="icon" type="image/png" href="/favicon-180.png"/>
<link rel="apple-touch-icon" href="/favicon-180.png"/>
<link rel="canonical" href="${url}"/>
<link rel="alternate" hreflang="es" href="${sitio + RUTAS.gift.es}"/>
<link rel="alternate" hreflang="en" href="${sitio + RUTAS.gift.en}"/>
<link rel="alternate" hreflang="x-default" href="${sitio + RUTAS.gift.es}"/>
<meta property="og:title" content="${esc(G.titulo)}"/>
<meta property="og:description" content="${esc(G.descripcion)}"/>
<meta property="og:image" content="${og}"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="${esc(G.og_alt)}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${url}"/>
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'es_MX'}"/>
<meta property="og:site_name" content="Triggui"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="theme-color" content="#1B0711"/>
<link rel="preload" as="font" type="font/woff2" href="/letra/sansita.woff2" crossorigin/>
<link rel="preload" as="font" type="font/woff2" href="/letra/jakarta.woff2" crossorigin/>
<link rel="stylesheet" href="/sitio.css"/>
<link rel="stylesheet" href="/trigguift/gift.css"/>
<script src="/sitio.js" defer></script>
<script src="/trigguift/gift.js" defer></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');</script>
<script defer src="/_vercel/insights/script.js"></script>
${datos.map((d) => '<script type="application/ld+json">' + JSON.stringify(d).replace(/</g, '\\u003c') + '</script>').join('\n')}
</head>
<body class="gift">
${aWhatsApp(cabecera('gift', lang, T))}
<main>
<section class="heroe"><div class="g-picado" aria-hidden="true">${PICADO}</div><div class="ancho"><div><span class="chip">🎁 ${esc(G.chip)}</span><h1>${esc(G.h1)}</h1><p class="sub">${esc(G.sub)}</p><div class="hacer">${boton('bt-p', G.cta, G.wa_texto, 'gift_inicio')}<a class="bt bt-s" href="#ideas" data-e="gift_ver_ideas">${esc(G.ideas_a)}</a></div><p class="bajo">${esc(G.bajo_cta)}</p></div>
<div class="g-escena"><button class="g-caja" type="button" data-estado="cerrada" data-otra="${esc(G.otra)}" aria-label="${esc(G.abre)}" aria-describedby="g-linea">${capa('sombra')}${capa('dentro')}${capa('idea')}${capa('frente', ' fetchpriority="high"')}${capa('tapa', ' fetchpriority="high"')}<span class="g-papelitos" aria-hidden="true"></span></button><p class="g-linea" id="g-linea" role="status" aria-live="polite">${esc(G.toca)}</p></div></div></section>
<section class="tramo" id="como"><div class="ancho"><h2>${esc(G.como_h)}</h2><ol class="g-pasos">${G.como.map(([a, b], i) => `<li><span aria-hidden="true">${i + 1}</span><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol></div></section>
<section class="tramo" id="ideas"><div class="ancho"><h2>${esc(G.ideas_h)}</h2><p class="entrada">${esc(G.ideas_p)}</p><div class="g-ideas">
${IDEAS.map(idea).join('\n')}
</div></div></section>
<section class="tramo" id="libros"><div class="ancho riel-cab"><div><h2>${G.libros_h.split('. ').map((x, i, l) => esc(x + (i < l.length - 1 ? '.' : ''))).join('<br>')}</h2><p class="entrada">${esc(G.libros_p)}</p></div><div class="riel-mueve">${flecha(-1, G.antes, 'M14.5 5l-7 7 7 7')}${flecha(1, G.despues, 'M9.5 5l7 7-7 7')}</div></div><div class="riel g-riel" id="riel">${IDEAS.map(({ id, libro }) => `<article class="tj g-libro"><img src="${IMG}tarjeta-${libro}__${lang}.webp" alt="${esc(G.tarjeta + G.ideas[id].libro + G.de + G.ideas[id].autor)}" width="460" height="690" loading="lazy" decoding="async"/><div class="tj-pie"><a class="tj-abrir" href="${app(libro)}" target="_blank" rel="noopener" aria-label="${esc(G.abrir + ': ' + G.ideas[id].libro)}" data-e="gift_riel_${id}">${esc(G.abrir)}</a></div></article>`).join('')}</div></section>
<section class="tramo" id="varios"><div class="ancho"><div class="g-envoltura"><div class="g-tarjeton"><h2>${esc(G.varios_h)}</h2><p>${esc(G.varios_p)}</p>${boton('g-bt', G.varios_a, G.wa_varios, 'gift_varios')}</div></div></div></section>
<section class="tramo" id="preguntas"><div class="ancho"><h2>${esc(G.preguntas_h)}</h2><div class="dudas">${G.preguntas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>
<section class="tramo"><div class="ancho"><h2>${esc(G.familia_h)}</h2><ul class="familia">${G.familia.map((x) => `<li><h3>${esc(x.t)}</h3><p>${esc(x.p)}</p><div>${x.ligas.map(([u, t, e]) => `<a class="liga" href="${u}"${fuera(u)} data-e="${e}">${esc(t)}</a>`).join('')}</div></li>`).join('')}</ul></div></section>
<section class="fin"><div class="ancho"><h2>${G.final_h.map(esc).join('<br>')}</h2>${boton('bt-p', G.cta, G.wa_texto, 'gift_final')}<p>${esc(G.final_wa)} <a href="${wa(G.wa_texto)}" target="_blank" rel="noopener" data-e="gift_final_whatsapp">${WHATSAPP[lang]}</a></p></div></section>
</main>
${pie('adultos', lang)}
<div class="flota" id="flota">${boton('bt-p', G.cta_corto, G.wa_texto, 'gift_flota')}<a class="flota-wa" href="${wa(G.wa_texto)}" target="_blank" rel="noopener" aria-label="${esc(G.cta)}" data-e="gift_flota_whatsapp">${WA}</a></div>
<script type="application/json" id="g-ideas">${JSON.stringify(Object.fromEntries(IDEAS.map(({ id }) => { const i = G.ideas[id]; return [id, pegado(`${G.para}${i.q}: ${minus(i.pieza)}${G.y}${dice(i)}${G.de}${i.autor}.`)]; }))).replace(/</g, '\\u003c')}</script>
</body>
</html>
`;
}
