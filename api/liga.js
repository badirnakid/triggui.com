// 📖 /l/<libro>/<parte> · la liga que alguien le manda a un amigo: «Te abrí un libro» (C1090; antes, «Abre tu libro», C1059). En el chat enseña la primera página, con el color de la parte que le tocó a
// quien la manda; al tocarla, la app cae ahí y pasa la página. No dice cuál libro es: se descubre al final. También /en/l/, /kids/l/ y /en/kids/l/ (vercel.json). No guarda nada ni sabe quién la mandó.
// Con una palabra en lugar del libro (/l/roca), empieza en la primera página: es la que Badir manda por LinkedIn, y en Analytics se cuenta aparte (linkedin / mensaje). Su tarjeta lleva el nombre de la
// historia y la imagen con todo en la franja de en medio (l=1): en los mensajes, LinkedIn la corta arriba y abajo. La de /whatsapp, igual.
// En inglés tiene sus palabras (/l/cookie), y abre el libro en inglés. /en/whatsapp, la misma puerta: el robot contesta en el idioma en que le escriben.
// /lunes · la historia de esta semana (api/_lunes.js): es a donde lleva el libro de la firma de correo. /lunes/2027-01-04, la de ese lunes: es la liga de cada cita del calendario. En Analytics: firma o calendario / lunes.
// /whatsapp · la puerta al WhatsApp de Triggui (/wa ya es de la sala de envío, y en Vercel el archivo le gana a la ruta), con «Quiero mi libro» ya escrito; al compartirla se ve el libro cerrado, el mismo que manda el robot.
// /si y /yes · lo que se le contesta en LinkedIn a quien dijo que sí (30 de diciembre de 2026, 22:16): el mismo WhatsApp, con «Sí, quiero uno cada lunes» ya escrito. El robot lo apunta y le abre el primero (pideCadaLunes, en api/wa.js).
import { PALABRAS, HOLA, TITULOS, INGLES } from './_palabras.js';
import { lunesDe, palabraDe, nombreDe, libroDe, abre } from './_lunes.js';
import { CADA_LUNES } from './_eeuu.js';
const DICE = {
  es: ['Te abrí un libro.', 'Pasa la página.', 'Pasar la página'], en: ['I opened a book for you.', 'Turn the page.', 'Turn the page'],
  wa: ['Te abrí un libro.', 'Ábrelo en tu WhatsApp.', 'Abrir WhatsApp'], 'wa-en': ['I opened a book for you.', 'Open it on your WhatsApp.', 'Open WhatsApp'],
  si: ['Uno cada lunes, en tu WhatsApp.', 'Toca y manda el mensaje que ya está escrito.', 'Abrir WhatsApp'], 'si-en': ['One every Monday, on your WhatsApp.', 'Tap and send the message that’s already written.', 'Open WhatsApp'],
  'es-kids': ['Te abrí un cuento.', 'Pasa la página.', 'Pasar la página'], 'en-kids': ['I opened a story for you.', 'Turn the page.', 'Turn the page']
};
const WA = (en, si) => 'https://wa.me/5215532394017?text=' + encodeURIComponent(si ? CADA_LUNES[en ? 'en' : 'es'] : en ? 'I want my book' : 'Quiero mi libro');
/** La página que enseña la tarjeta de la liga y manda a su lugar. */
function pinta(res, { en, kids, titulo, que, abrir, va, img, yo, orilla = 86400 }) {
  const liga = va.replace(/&/g, '&amp;');
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + orilla); res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(200).send(`<!doctype html><html lang="${en ? 'en' : 'es'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><meta name="description" content="${que}">${yo ? `<link rel="canonical" href="${yo}"><meta property="og:url" content="${yo}">` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="Triggui"><meta property="og:title" content="${titulo}"><meta property="og:description" content="${que}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta name="twitter:card" content="summary_large_image"><script>location.replace(${JSON.stringify(va)})</script><style>html{background:${kids ? '#fff' : '#050507'}}body{margin:0;min-height:100vh;display:grid;place-items:center;font:600 16px system-ui,sans-serif}a{color:${kids ? '#000' : '#fff'};padding:16px 24px}</style></head><body><a href="${liga}">${abrir}</a></body></html>`);
}
/** La de un lunes: con fecha, la de su semana; sin ella (o con una que no lo es), la de hoy, que en la orilla dura diez minutos para que el lunes amanezca con la suya. */
function deLunes(q, res) {
  const en = q.i === 'en', f = /^\d{4}-\d{2}-\d{2}$/.test(String(q.f || '')) && !Number.isNaN(Date.parse(q.f)) ? String(q.f) : '', l = lunesDe(f ? new Date(f + 'T18:00:00Z') : new Date()), w = palabraDe(l), [, que, abrir] = DICE[en ? 'en' : 'es'];
  return pinta(res, { en, titulo: nombreDe(w, en), que, abrir, va: abre(w, en, f || q.de === 'calendario' ? 'calendario' : 'firma'), img: 'https://triggui.com/hoja/' + libroDe(w) + '/1.jpg?' + (en ? 'i=en&amp;' : '') + 'l=1&amp;v=3', yo: 'https://triggui.com' + (en ? '/en' : '') + '/lunes' + (f ? '/' + l : ''), orilla: f ? 86400 : 600 });
}
export default function handler(req, res) {
  const q = req.query || {}; if (q.s === '1') return deLunes(q, res);
  const wa = q.w === '1', si = wa && q.si === '1', kids = q.k === '1', d = String(q.b || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 160), suya = !kids && Object.hasOwn(INGLES, d) ? INGLES[d] : null, en = q.i === 'en' || !!suya, hola = !en && !kids && d === 'hola', palabra = suya || hola || !en && !kids && Object.hasOwn(PALABRAS, d) ? d : '';
  const b = hola ? HOLA : suya ? PALABRAS[suya[0]] : palabra ? PALABRAS[palabra] : d, p = Math.max(0, Math.min(4, Math.floor(Number(q.p)) || 0)) || (palabra ? 1 : 0), [dice, que, abrir] = wa ? DICE[(si ? 'si' : 'wa') + (en ? '-en' : '')] : DICE[(en ? 'en' : 'es') + (kids ? '-kids' : '')];
  const titulo = suya ? suya[1] : palabra && Object.hasOwn(TITULOS, palabra) ? TITULOS[palabra] : dice;
  const va = wa ? WA(en, si) : 'https://app.triggui.com' + (kids ? '/kids/' : '/') + (b ? '?libro=' + b + (p ? '&hoja=' + p : '') + '&de=amigo&lang=' + (en ? 'en' : 'es') + (palabra ? '&utm_source=' + (hola ? 'redes' : 'linkedin') + '&utm_medium=mensaje&utm_campaign=' + palabra : '&utm_source=triggui&utm_medium=referral&utm_campaign=hoja') : ''), img = wa ? 'https://triggui.com/hoja/' + PALABRAS.roca + '/0.jpg?c=1&amp;l=1&amp;v=3' : b ? 'https://triggui.com/hoja/' + b + '/' + (p || 2) + '.jpg?' + (en ? 'i=en&amp;' : '') + (kids ? 'k=1&amp;' : '') + (palabra ? 'l=1&amp;' : '') + 'v=3' : 'https://triggui.com/og/' + (kids ? 'kids' : 'adultos') + (en ? '-en' : '-es') + '.jpg';
  // La imagen va por /hoja/<libro>/<parte>.jpg (vercel.json la manda a api/hoja.js): Facebook obedece el robots.txt, que cierra /api/, y la liga salía sin imagen en Facebook, Messenger e Instagram.
  // Su propia dirección, y ningún «refresh»: LinkedIn lo seguía (aun dentro de <noscript>) y enseñaba la tarjeta de la app en lugar de la página del libro (visto en su Post Inspector el 30 de diciembre de 2026).
  const yo = si ? 'https://triggui.com/' + (en ? 'yes' : 'si') : wa ? 'https://triggui.com' + (en ? '/en' : '') + '/whatsapp' : b ? 'https://triggui.com' + (en && !suya ? '/en' : '') + (kids ? '/kids' : '') + '/l/' + (palabra || b + (p ? '/' + p : '')) : '';
  return pinta(res, { en, kids, titulo, que, abrir, va, img, yo });
}
