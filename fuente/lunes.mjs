/* ✍️ La historia de cada lunes, en la firma de correo y en el calendario (C1123, go de Badir del 30 de diciembre de 2026, 17:40): /firma/ y /calendario/, y sus gemelas en inglés. Las escribe construye.mjs.
 * · La firma lleva el libro cerrado, que no cambia: Gmail se queda con su propia copia de la imagen que se pega, y una que cambiara sola se quedaría vieja. Lo que cambia es lo que abre: triggui.com/lunes.
 * · El calendario es /lunes.ics (api/calendario.js). Aquí solo se escoge en cuál ponerlo; en iPhone, el suyo va primero, y Google solo deja agregarlo desde la computadora (support.google.com/calendar/answer/37100, 30 de diciembre de 2026). Las historias y su orden, en api/_lunes.js. */
import { TEXTOS } from './textos.mjs';
import { cabecera, pie, RUTAS, EN_LA_APP } from './plantilla.mjs';
const SITIO = 'https://triggui.com', esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const LUNES = { firma: { es: '/firma/', en: '/en/signature/' }, calendario: { es: '/calendario/', en: '/en/calendar/' } };
const T = {
  es: {
    firma: {
      titulo: 'Un libro en tu firma de correo · Triggui', descripcion: 'Un libro cerrado al final de tus correos. Quien lo toca abre una historia corta, y cada lunes es otra.',
      h1: 'Un libro en tu firma', entrada: 'Va al final de tus correos. Quien lo toca abre una historia corta, y cada lunes es otra.',
      carta: ['Va el archivo que me pediste.', 'Nos vemos el jueves.'], nombre: 'Tu nombre', toca: 'Toca el libro', trae: 'Trae una historia, y cada lunes es otra.', alt: 'Un libro cerrado',
      copiar: 'Copiar mi firma', copiado: 'Copiada ✓', ver: 'Abrir la de esta semana', donde: 'Dónde se pega',
      pasos: [['Gmail, en la computadora', '«Configuración», «Ver toda la configuración», «Firma». Pégala debajo de tu nombre y, hasta abajo, «Guardar cambios». Si aún no tienes firma, toca «Crear nueva».'], ['Outlook', '«Configuración», «Cuentas», «Firmas». Pégala debajo de tu nombre y guarda.']],
      otra: 'También va en tu calendario', otra_a: 'Ponerla en mi calendario'
    },
    calendario: {
      titulo: 'Una historia para tu lunes, en tu calendario · Triggui', descripcion: 'Cada lunes a las 8:00, una historia corta en tu calendario. Siempre sale de un libro y se lee en treinta segundos.',
      h1: 'Una historia para tu lunes', entrada: 'En tu calendario, cada lunes a las 8:00. Siempre sale de un libro y se lee en treinta segundos.',
      hora: 'Lunes, 8:00', cual: '🥇 El miedo al agua', abre: '¿De qué libro es? Ábrelo:', boton: ['Google Calendar', 'iPhone o Mac', 'Outlook'], nota: 'Google Calendar se agrega desde la computadora, y después también sale en tu teléfono. No ocupa tu agenda y es gratis; para quitarla, borra ese calendario.',
      otra: 'También va en tu correo', otra_a: 'Ponerla en mi firma'
    },
    historia: ['El nadador con más medallas de la historia le tenía miedo al agua.', 'De niño no quería meter ni la cara, y hacía berrinche en la alberca.', 'Le dijeron que flotara boca arriba.', 'Así empezó todo.']
  },
  en: {
    firma: {
      titulo: 'A book in your email signature · Triggui', descripcion: 'A closed book at the end of your emails. Whoever taps it opens a short story, and every Monday it is a new one.',
      h1: 'A book in your signature', entrada: 'It goes at the end of your emails. Whoever taps it opens a short story, and every Monday it is a new one.',
      carta: ['Here is the file you asked for.', 'See you on Thursday.'], nombre: 'Your name', toca: 'Tap the book', trae: 'A new story inside every Monday.', alt: 'A closed book',
      copiar: 'Copy my signature', copiado: 'Copied ✓', ver: 'Open this week’s', donde: 'Where to paste it',
      pasos: [['Gmail, on your computer', '“Settings”, “See all settings”, “Signature”. Paste it under your name and, at the very bottom, “Save Changes”. If you have no signature yet, tap “Create new”.'], ['Outlook', '“Settings”, “Accounts”, “Signatures”. Paste it under your name and save.']],
      otra: 'Also in your calendar', otra_a: 'Put it in my calendar'
    },
    calendario: {
      titulo: 'A story for your Monday, in your calendar · Triggui', descripcion: 'Every Monday at 8:00, Mexico time, a short story in your calendar. It always comes from a book and takes thirty seconds to read.',
      h1: 'A story for your Monday', entrada: 'In your calendar, every Monday at 8:00, Mexico time. It always comes from a book and takes thirty seconds to read.',
      hora: 'Monday, 8:00', cual: '🥇 Afraid of the water', abre: 'Which book is it from? Open it:', boton: ['Google Calendar', 'iPhone or Mac', 'Outlook'], nota: 'Google Calendar is added from a computer, and then it shows on your phone too. It does not block your time and it is free; to remove it, delete that calendar.',
      otra: 'Also in your email', otra_a: 'Put it in my signature'
    },
    historia: ['The swimmer with the most medals ever was afraid of the water.', 'As a boy, he refused to put his face in, and he threw tantrums at the pool.', 'They told him to float on his back instead.', 'That\'s how it all began.']
  }
};
export { T as TEXTOS_LUNES };
/** La firma, tal como se pega en un correo: con sus estilos adentro, porque un correo no trae hoja de estilo. */
export function firma(lang) {
  const t = T[lang].firma, va = SITIO + (lang === 'en' ? '/en' : '') + '/lunes';
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="padding:0 12px 0 0;vertical-align:middle"><a href="${va}" style="text-decoration:none"><img src="${SITIO}/firma/libro.png" width="46" height="72" alt="${esc(t.alt)}" style="display:block;border:0"></a></td><td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px"><a href="${va}" style="color:#1a1a1a;font-weight:bold;text-decoration:none">${esc(t.toca)}</a><br><span style="color:#5f6368;font-size:13px">${esc(t.trae)}</span></td></tr></table>`;
}
const ESTILO = {
  firma: `.carta{max-width:500px;margin:38px 0 0;padding:28px 30px;border-radius:16px;background:#fff;color:#202124;font:15px/1.6 Arial,Helvetica,sans-serif}.carta p+p{margin-top:12px}.carta .nombre{margin:22px 0 14px}.carta table{max-width:100%}`,
  calendario: `.cita{max-width:500px;margin:38px 0 0;padding:26px 28px 24px;border-radius:16px;background:#fff;color:#202124;border-left:7px solid #4DA0CB}.cita small{display:block;color:#5f6368;font-size:14.5px}.cita b{display:block;margin:3px 0 14px;font:700 21px/1.3 var(--texto);color:inherit}.cita p{color:#3c4043;font-size:15.5px;line-height:1.55}.cita p+p{margin-top:9px}.cita a{color:#1a56b8;overflow-wrap:anywhere}`
}, COMUN = `.hacer{display:flex;flex-wrap:wrap;gap:12px 14px;margin-top:30px}@media(max-width:560px){.hacer .bt{flex:1 1 100%}}.hoja-legal .bajo{margin-top:18px}.hoja-legal section.otra{margin-top:clamp(52px,8vw,84px)}`;
function marco(cual, lang, cuerpo, guion = '') {
  const t = T[lang][cual], R = LUNES[cual], og = SITIO + '/og/adultos-' + lang + '.jpg', A = TEXTOS.adultos[lang];
  const cab = cabecera('adultos', lang, { ...A, nav: A.nav.map(([u, ...x]) => [u.startsWith('#') ? RUTAS.adultos[lang] + u : u, ...x]) }).replace(/href="#form"/g, `href="${RUTAS.adultos[lang]}#form"`).replace('<a href="/" hreflang', `<a href="${R.es}" hreflang`).replace('<a href="/en/" hreflang', `<a href="${R.en}" hreflang`);
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(t.titulo)}</title>
<meta name="description" content="${esc(t.descripcion)}"/>
<script>document.documentElement.className='js';${EN_LA_APP(false)}</script>
<link rel="icon" type="image/png" href="/favicon-180.png"/>
<link rel="canonical" href="${SITIO + R[lang]}"/>
<link rel="alternate" hreflang="es" href="${SITIO + R.es}"/>
<link rel="alternate" hreflang="en" href="${SITIO + R.en}"/>
<link rel="alternate" hreflang="x-default" href="${SITIO + R.es}"/>
<meta property="og:title" content="${esc(t.titulo)}"/>
<meta property="og:description" content="${esc(t.descripcion)}"/>
<meta property="og:image" content="${og}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${SITIO + R[lang]}"/>
<meta property="og:site_name" content="Triggui"/>
<meta name="theme-color" content="#0B0F1A"/>
<link rel="preload" as="font" type="font/woff2" href="/letra/fraunces.woff2" crossorigin/>
<link rel="stylesheet" href="/sitio.css"/>
<style>${COMUN}${ESTILO[cual]}</style>
<script src="/sitio.js" defer></script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="adultos">
${cab}
<main class="ancho hoja-legal">
<h1>${esc(t.h1)}</h1><p class="entrada">${esc(t.entrada)}</p>
${cuerpo}
<section class="otra"><h2>${esc(t.otra)}</h2><div class="hacer"><a class="bt bt-s" href="${LUNES[cual === 'firma' ? 'calendario' : 'firma'][lang]}" data-e="lunes_otra">${esc(t.otra_a)}</a></div></section>
</main>
${pie('adultos', lang)}
${guion}</body>
</html>
`;
}
export function paginaFirma(lang) {
  const t = T[lang].firma, va = (lang === 'en' ? '/en' : '') + '/lunes';
  return marco('firma', lang, `<div class="carta">${t.carta.map((x) => `<p>${esc(x)}</p>`).join('')}<p class="nombre">${esc(t.nombre)}</p><div id="firma">${firma(lang)}</div></div>
<div class="hacer"><button class="bt bt-p" type="button" id="copia" data-listo="${esc(t.copiado)}" data-e="firma_copia">${esc(t.copiar)}</button><a class="bt bt-s" href="${va}" target="_blank" rel="noopener" data-e="firma_ver">${esc(t.ver)}</a></div>
<section><h2>${esc(t.donde)}</h2>${t.pasos.map(([a, b]) => `<h3>${esc(a)}</h3><p>${esc(b)}</p>`).join('')}</section>`, `<script>
(function(){var b=document.getElementById('copia'),f=document.getElementById('firma'),antes=b.textContent,r;
function ya(){b.textContent=b.dataset.listo;clearTimeout(r);r=setTimeout(function(){b.textContent=antes},2600)}
function aMano(){var s=getSelection(),q=document.createRange();q.selectNode(f.firstElementChild);s.removeAllRanges();s.addRange(q);if(document.execCommand('copy')){s.removeAllRanges();ya()}}
b.addEventListener('click',function(){var h=f.innerHTML,t=f.innerText.replace(/\\s+/g,' ').trim()+' '+f.querySelector('a').href;
if(!navigator.clipboard||!window.ClipboardItem)return aMano();
navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([h],{type:'text/html'}),'text/plain':new Blob([t],{type:'text/plain'})})]).then(ya,aMano)})})();
</script>
`);
}
/** A dónde lleva cada botón del calendario. Los tres quedan suscritos: cada lunes llega sola la que sigue. */
export function calendarios(lang) {
  const ics = 'triggui.com' + (lang === 'en' ? '/en' : '') + '/lunes.ics', n = encodeURIComponent(T[lang].calendario.h1);
  return ['https://calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://' + ics), 'webcal://' + ics, 'https://outlook.live.com/calendar/0/addfromweb?url=' + encodeURIComponent('https://' + ics) + '&name=' + n];
}
export function paginaCalendario(lang) {
  const t = T[lang].calendario, va = SITIO + (lang === 'en' ? '/en' : '') + '/lunes', L = calendarios(lang);
  return marco('calendario', lang, `<div class="hacer">${t.boton.map((x, i) => `<a class="bt ${i ? 'bt-s' : 'bt-p'}" href="${esc(L[i])}"${/^https/.test(L[i]) ? ' target="_blank" rel="noopener"' : ''} data-e="calendario_${['google', 'apple', 'outlook'][i]}">${esc(x)}</a>`).join('')}</div><p class="bajo">${esc(t.nota)}</p>
<div class="cita"><small>${esc(t.hora)}</small><b>${esc(t.cual)}</b>${T[lang].historia.map((x) => `<p>${esc(x)}</p>`).join('')}<p>${esc(t.abre)} <a href="${va}">${va.replace('https://', '')}</a></p></div>`, `<script>
(function(){if(!/iPhone|iPad|iPod/.test(navigator.userAgent))return;var h=document.querySelector('.hacer'),a=h.children;a[0].className='bt bt-s';a[1].className='bt bt-p';h.insertBefore(a[1],a[0])})();
</script>
`);
}
