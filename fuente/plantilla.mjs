/* 🏗️ La plantilla de la portada y de Kids. Las palabras viven en textos.mjs; los libros, en libros.json (la copia de
 * app.triggui.com/vitrina.json con que se publicó); lo que se dibuja con ellos, en piezas.js. Aquí solo se acomoda. */
import { TEXTOS, PLANES, WHATSAPP, MI_PLAN, APP, PAGO_PROPIO } from './textos.mjs';
import { LEGAL } from './legal.mjs';

const GA = 'G-ZKG8ZNSB35';
const LADAS = [['🇲🇽', 52], ['🇺🇸', 1], ['🇪🇸', 34], ['🇦🇷', 54], ['🇨🇴', 57], ['🇵🇪', 51], ['🇨🇱', 56], ['🇪🇨', 593], ['🇻🇪', 58], ['🇨🇷', 506], ['🇵🇦', 507], ['🇸🇻', 503], ['🇬🇹', 502], ['🇭🇳', 504], ['🇳🇮', 505], ['🇧🇴', 591], ['🇵🇾', 595], ['🇺🇾', 598], ['🇧🇷', 55], ['🇬🇧', 44], ['🇩🇪', 49], ['🇫🇷', 33], ['🇮🇹', 39], ['🇵🇹', 351]];
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.11.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.07-.12-.27-.2-.57-.34M12.05 21.79a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.8 9.8 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.42"/></svg>';
const PALOMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.7 2.3 3.5-.4 1 3.4 3.2 1.5-.900 3.4L23 14.2l-2.6 2.4-.2 3.5-3.5.5-2 2.9L11.5 22 8 23l-1.9-3-3.4-.7.1-3.5L.5 13.2l1.7-3.1-.700-3.5 3.3-1.2L6 2.1l3.5.700z"/><path d="M7.5 12.2l3 3 6-6.3" fill="none" stroke="#1F2C34" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plano = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const fuera = (u) => (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '');
const wa = (texto) => WHATSAPP.liga + '?text=' + encodeURIComponent(texto);
/** Dentro de la app de las tiendas (window.ReactNativeWebView solo existe ahí) el sitio no enseña planes ni formularios: App Store (3.1.1(a)) y
 *  Google Play (Pagos, 4) no permiten llevar a otro pago desde la app. Sus páginas regresan a la app; solo se abre el aviso de privacidad,
 *  que las dos tiendas piden también adentro: sin menú, sin pie, sin términos y con su regreso; el correo y «Mi plan», como texto, porque la app
 *  no abre correos y no lleva a pagos. Lo cuida scripts/prueba-en-la-app.mjs. */
export const EN_LA_APP = (kids) => `if(window.ReactNativeWebView)location.replace('https://app.triggui.com/${kids ? 'kids/' : ''}')`;
export const RUTAS = { adultos: { es: '/', en: '/en/' }, kids: { es: '/kids/', en: '/en/kids/' }, gift: { es: '/trigguift/', en: '/en/trigguift/' } };

function cabeza(cat, lang, T, l) {
  const url = 'https://triggui.com' + RUTAS[cat][lang], kids = cat === 'kids', og = 'https://triggui.com/og/' + cat + '-' + lang + '.jpg';
  const datos = [
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': 'https://triggui.com/#org', name: 'Triggui', url: 'https://triggui.com/', logo: 'https://triggui.com/favicon-180.png', image: og, description: TEXTOS.adultos[lang].descripcion, sameAs: ['https://www.instagram.com/triggui/', APP.iphone, APP.android], parentOrganization: { '@type': 'Organization', name: 'Trestme', url: 'https://trestme.com/' } },
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': 'https://triggui.com/#sitio', url: 'https://triggui.com/', name: 'Triggui', inLanguage: lang === 'en' ? 'en' : 'es-MX', publisher: { '@id': 'https://triggui.com/#org' } },
    { '@context': 'https://schema.org', '@type': 'Service', name: kids ? 'Triggui Kids' : 'Triggui', url, description: T.descripcion, provider: { '@id': 'https://triggui.com/#org' }, areaServed: 'MX', offers: PLANES.map((p) => ({ '@type': 'Offer', name: 'Triggui ' + T[p.id], price: String(p.valor), priceCurrency: 'MXN', url: url + '#planes' })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: T.preguntas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plano(a) } })) }
  ];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(T.titulo)}</title>
<meta name="description" content="${esc(T.descripcion)}"/>
<script>document.documentElement.className='js';${EN_LA_APP(kids)}</script>
<link rel="icon" type="image/png" href="/favicon-180.png"/>
<link rel="apple-touch-icon" href="/favicon-180.png"/>
<link rel="canonical" href="${url}"/>
<link rel="alternate" hreflang="es" href="https://triggui.com${RUTAS[cat].es}"/>
<link rel="alternate" hreflang="en" href="https://triggui.com${RUTAS[cat].en}"/>
<link rel="alternate" hreflang="x-default" href="https://triggui.com${RUTAS[cat].es}"/>
<meta property="og:title" content="${esc(T.titulo)}"/>
<meta property="og:description" content="${esc(T.descripcion)}"/>
<meta property="og:image" content="${og}"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="${esc(T.lema)}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${url}"/>
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'es_MX'}"/>
<meta property="og:site_name" content="Triggui"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="theme-color" content="${kids ? '#0B0F1A' : '#0B0F1A'}"/>
<link rel="preload" as="font" type="font/woff2" href="/letra/${kids ? 'fredoka' : 'fraunces'}.woff2" crossorigin/>
<link rel="preload" as="font" type="font/woff2" href="/letra/jakarta.woff2" crossorigin/>
<link rel="stylesheet" href="/sitio.css"/>
<script src="/piezas.js" defer></script>
<script src="/sitio.js" defer></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');</script>
<script defer src="/_vercel/insights/script.js"></script>
${datos.map((d) => '<script type="application/ld+json">' + JSON.stringify(d).replace(/</g, '\\u003c') + '</script>').join('\n')}
</head>`;
}

export function cabecera(cat, lang, T) {
  const idioma = '<div class="idioma" role="group" aria-label="' + T.idioma + '">' + [['es', 'Español', 'es-MX'], ['en', 'English', 'en']].map(([k, t, h]) => `<a href="${RUTAS[cat][k]}" hreflang="${h}" lang="${k}"${k === lang ? ' class="on" aria-current="true"' : ''}>${t}</a>`).join('') + '</div>';
  return `<header class="cab" id="cab"><div class="ancho cab-in"><a class="cab-logo" href="${RUTAS.adultos[lang]}" aria-label="Triggui"><img src="/trigguiletrasblanco.webp" alt="Triggui" width="87" height="24"/></a><nav class="cab-nav" aria-label="${lang === 'en' ? 'Main' : 'Principal'}">${T.nav.map(([u, t]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>${idioma}<a class="bt bt-p" href="#form" data-e="cab_cta">${esc(T.cta_corto)}</a><button class="cab-menu" type="button" aria-expanded="false" aria-controls="panel" aria-label="${T.menu}" data-abre="${T.menu}" data-cierra="${T.cierra}"><i></i><i></i></button></div></header>
<div class="panel" id="panel">${T.nav.map(([u, t, s]) => `<a href="${u}">${esc(t)}<small>${esc(s)}</small></a>`).join('')}<a href="${APP.espiral}">${esc(T.pie.mi_espiral)}<small>${lang === 'en' ? 'With your member key' : 'Con tu clave de miembro'}</small></a><a class="bt bt-p" href="#form" data-e="menu_cta">${esc(T.cta)}</a></div>`;
}

function demo(lang, T, l, P, q) {
  const D = T.demo;
  return `<div class="demo" id="preview"><div class="tel"><div class="tel-luz"><div class="tel-barra"><img src="/favicon-180.png" alt="" width="180" height="180"/><div><b>Triggui ${PALOMA}</b><small data-quieto="${esc(D.barra)}" data-escribe="${esc(D.escribe)}">${esc(D.barra)}</small></div></div><div class="tel-chat" id="chat" role="log" aria-live="polite" tabindex="0" aria-label="WhatsApp">${q ? P.pregunta(q, D) : P.mensaje(l, lang, D)}</div></div><button class="tel-abajo" type="button" aria-label="${esc(D.abajo)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b>1</b></button></div><p class="demo-ayuda" id="demo-ayuda" aria-live="polite">${esc(D.ayuda)}</p><template id="demo-fin">${esc(D.fin)} <a href="#form" data-e="demo_cta">${esc(D.fin_cta)}</a></template></div>`;
}

function hazlo(cat, lang, T) { return `<div class="hacer"><a class="bt bt-p" href="#form" data-e="hero_cta">${esc(T.cta)}</a><a class="bt bt-s" href="${esc(wa(T.wa_texto))}" target="_blank" rel="noopener" data-e="hero_whatsapp">${WA}${esc(T.wa)}</a></div><p class="bajo">${esc(T.bajo_cta)}</p>`; }

function riel(cat, lang, T, V, P) {
  const f = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<section class="tramo" id="${cat === 'kids' ? 'cuentos' : 'libros'}"><div class="ancho riel-cab"><div><h2>${esc(T.libros_h)}</h2><p class="entrada">${esc(T.libros_p)}</p></div><div class="riel-mueve"><button type="button" data-mueve="-1" aria-label="${T.antes}">${f('M14.5 5l-7 7 7 7')}</button><button type="button" data-mueve="1" aria-label="${T.despues}">${f('M9.5 5l7 7-7 7')}</button></div></div><div class="riel" id="riel">${P.riel(V.libros, lang, T)}</div></section>`;
}

function alta(cat, lang, T) {
  return `<section class="tramo"><div class="ancho alta-dos"><div><h2>${esc(T.alta_h)}</h2><ol class="pasos">${T.pasos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol></div><div id="form">${cat === 'kids' ? '<span id="empieza"></span>' : ''}<form class="alta" id="alta" data-alta="${cat}" onsubmit="return false" novalidate aria-label="${esc(T.alta_h)}"><input type="text" name="website" class="oculto" data-c="trampa" tabindex="-1" autocomplete="off" aria-hidden="true" title="${T.trampa}"/><label for="a-nombre">${T.nombre}</label><input id="a-nombre" type="text" data-c="nombre" name="name" autocomplete="given-name" autocapitalize="words"/><label for="a-correo">${T.correo}</label><input id="a-correo" type="email" data-c="correo" name="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false"/><label for="a-tel">${T.tel}</label><div class="alta-tel"><select data-c="pais" aria-label="${T.pais}" autocomplete="tel-country-code">${LADAS.map(([b, n]) => `<option value="+${n}">${b} +${n}</option>`).join('')}</select><input id="a-tel" type="tel" data-c="tel" name="tel" autocomplete="tel-national" inputmode="tel" placeholder="55 1234 5678" aria-describedby="a-wa"/></div><p class="alta-nota" id="a-wa">${esc(T.wa_nota)}</p><button class="bt bt-p" type="submit">${esc(T.cta)}</button><p class="alta-estado" role="status" aria-live="polite" hidden></p><p class="alta-letra">${T.letra}</p></form></div></div></section>`;
}

function espiral(cat, lang, T, V, P) {
  return `<section class="tramo" id="espiral"><div class="ancho esp"><div><h2>${esc(T.espiral_h)} 🌀</h2><p class="entrada">${esc(T.espiral_p)}</p><p class="esp-p2">${esc(T.espiral_p2)}</p><a class="liga" href="${APP.espiral}" target="_blank" rel="noopener" data-e="espiral_entrar">${esc(T.espiral_a)}</a></div><div class="caracol" id="caracol">${P.espiral(V.espiral, lang)}</div></div></section>`;
}

function planes(cat, lang, T) {
  const marca = cat + '-' + lang, sufijo = cat === 'kids' ? '_kids' : '';
  return `<section class="tramo"><div class="ancho" id="planes"><h2>${esc(T.planes_h)}</h2><p class="entrada">${esc(T.planes_p)}</p><div class="planes">${PLANES.map((p) => {
    const nombre = T[p.id], si = p.id === 'completo';
    return `<article class="plan${si ? ' plan-si' : ''}"><h3>${nombre}${si ? `<span>${T.mas}</span>` : ''}</h3><p class="plan-precio"><b>${p.precio}</b>${p.id === 'anual' ? T.anio : T.mes}</p>${p.id === 'anual' ? `<p class="plan-ahorro">${T.ahorro}</p>` : ''}<ul>${T.incluye[p.id].map((x) => `<li>${x}</li>`).join('')}</ul><a class="bt ${si ? 'bt-p' : 'bt-s'}" href="${p.liga}?client_reference_id=${marca}&amp;utm_content=${marca}&amp;locale=${lang === 'en' ? 'en' : 'es-419'}" data-plan="${p.evento}${sufijo}" data-valor="${p.valor}" data-nombre="Triggui ${TEXTOS.adultos.es[p.id]}"${PAGO_PROPIO ? ` data-pagar="${p.id}"` : ''}>${T.elegir}${nombre}</a></article>`;
  }).join('')}</div><p class="planes-pie">${T.stripe}<span>${T.otro}</span></p></div></section>`;
}

function familia(T) { return `<section class="tramo"><div class="ancho"><h2>${esc(T.familia_h)}</h2><ul class="familia">${T.familia.map((x) => `<li><h3>${esc(x.t)}</h3><p>${esc(x.p)}</p><div>${x.ligas.map(([u, t, e]) => `<a class="liga" href="${u}"${fuera(u)} data-e="${e}">${esc(t)}</a>`).join('')}</div></li>`).join('')}</ul></div></section>`; }
function dudas(T) { return `<section class="tramo" id="preguntas"><div class="ancho"><h2>${esc(T.preguntas_h)}</h2><div class="dudas">${T.preguntas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div></div></section>`; }
function fin(lang, T) { return `<section class="fin"><div class="ancho"><h2>${esc(T.final_h)}</h2><a class="bt bt-p" href="#form" data-e="final_cta">${esc(T.cta)}</a><p>${esc(T.final_wa)} <a href="${esc(wa(T.wa_texto))}" target="_blank" rel="noopener" data-e="final_whatsapp">${WHATSAPP[lang]}</a></p></div></section>`; }
function tres(id, h, lista) { return `<section class="tramo" id="${id}"><div class="ancho"><h2>${esc(h)}</h2><div class="tres">${lista.map(([i, t, p]) => `<div><i aria-hidden="true">${i}</i><h3>${esc(t)}</h3><p>${esc(p)}</p></div>`).join('')}</div></div></section>`; }

/** El pie de Triggui: es el mismo en todo el sitio. */
export function pie(cat, lang, abre = '') {   // abre: la portada en inglés abre la app en inglés
  const T = TEXTOS[cat][lang], p = T.pie, R = RUTAS, casa = R[cat][lang], legal = lang === 'en' ? '/en/privacy' : '/privacy', li = (l) => '<ul>' + l.map(([u, t]) => `<li><a href="${u}"${fuera(u)}>${esc(t)}</a></li>`).join('') + '</ul>';
  return `<footer class="pie"><div class="ancho"><div class="pie-in"><div><a href="${R.adultos[lang]}" aria-label="Triggui"><img src="/trigguiletrasblanco.webp" alt="Triggui" width="94" height="26" loading="lazy"/></a><p class="pie-lema">${esc(T.lema)}</p></div><div><h2>${p.triggui}</h2>${li([[casa + (cat === 'kids' ? '#cuentos' : '#libros'), p.libros], [casa + '#planes', p.planes], cat === 'kids' ? [R.adultos[lang], p.adultos] : [R.kids[lang], p.kids], [R.gift[lang], p.gift]])}</div><div><h2>${p.cuenta}</h2>${li([[APP.espiral, p.mi_espiral], [MI_PLAN, p.mi_plan], [(cat === 'kids' ? APP.kids : APP.web) + abre, p.app]])}</div><div><h2>${p.contacto}</h2>${li([[WHATSAPP.liga, 'WhatsApp ' + WHATSAPP[lang]], ['https://www.instagram.com/triggui/', 'Instagram']])}</div></div><div class="pie-fin"><span>© 2026 Triggui · <a href="${legal}">${p.privacidad}</a> · <a href="${legal}#terminos">${p.terminos}</a></span><span>${p.casa} <a href="https://trestme.com" target="_blank" rel="noopener">Trestme</a></span></div></div></footer>`;
}

/** Una página entera. V: los libros de su lista (adultos o kids) de libros.json; TOQUES: los botones del chat de api/wa.js; S: las preguntas de los lunes de adultos
 *  y de Kids en cada idioma (preguntas.json, preguntas-en.json, preguntas-kids.json y preguntas-kids-en.json): el teléfono pregunta la de la semana y contesta como el robot. */
export function pagina(cat, lang, V, generado, P, TOQUES, S) {
  const T = TEXTOS[cat][lang], l = V.libros[0], kids = cat === 'kids';
  const color = kids ? '' : ` style="--acento:${l.acento};${l.luces.map((c, i) => `--l${i + 1}:${c}`).join(';')}"`;
  const uno = (x) => { const { es, en, ...r } = x; return { ...r, [lang]: x[lang] }; };
  const datos = { cat, lang, generado, libro: uno(l), toques: TOQUES[kids ? 'k' : 'a'][lang], T: { demo: T.demo, abrir: T.abrir, oir: T.oir, parar: T.parar, portada: T.portada, edicion: T.edicion } };
  const suyas = S ? S[cat][lang] : null, q = suyas ? P.deLaSemana(suyas, suyas.calendario[0].lunes + 'T12:00:00') : null;
  if (q) datos.pregunta = { ...q, libros: Object.fromEntries(Object.entries(suyas.libros).map(([a, x]) => [a, x.slice(0, 2)])) };   // la primera, con dos libros por ánimo: lo que se ve si la app no contesta
  const cuerpo = [
    `<section class="heroe"><div class="ancho"><div>${kids ? `<span class="chip">🧸 ${esc(T.chip)}</span>` : ''}<h1>${esc(T.h1)}</h1><p class="sub">${esc(T.sub)}</p>${hazlo(cat, lang, T)}</div>${demo(lang, T, l, P, q)}</div></section>`,
    kids ? tres('como', T.como_h, T.como) : '', riel(cat, lang, T, V, P), kids ? tres('cuidado', T.cuidado_h, T.cuidado) : '', alta(cat, lang, T), espiral(cat, lang, T, V, P),
    kids ? '' : `<section class="mani" aria-label="Triggui"><div class="ancho">${T.manifiesto.map((x) => `<p>${esc(x)}</p>`).join('')}</div></section>`,
    planes(cat, lang, T), familia(T), dudas(T), fin(lang, T)
  ].filter(Boolean).join('\n');
  return `${cabeza(cat, lang, T, l)}
<body class="${cat}"${color}>
<div class="cielo" aria-hidden="true">${kids ? '<i class="luna"></i>' : ''}</div>
${cabecera(cat, lang, T)}
<main>
${cuerpo}
</main>
${pie(cat, lang, lang === 'en' ? '?lang=en' : '')}
<div class="flota" id="flota"><a class="bt bt-p" href="#form" data-e="flota_cta">${esc(T.cta_corto)}</a><a class="flota-wa" href="${esc(wa(T.wa_texto))}" target="_blank" rel="noopener" aria-label="${esc(T.wa)}" data-e="flota_whatsapp">${WA}</a></div>
<script type="application/json" id="tg-datos">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>
</body>
</html>
`;
}

/** El aviso de privacidad y los términos: /privacy y /en/privacy. */
export function legal(lang) {
  const L = LEGAL[lang], T = TEXTOS.adultos[lang], url = { es: 'https://triggui.com/privacy', en: 'https://triggui.com/en/privacy' }, og = 'https://triggui.com/og/adultos-' + lang + '.jpg';
  const cab = cabecera('adultos', lang, { ...T, nav: T.nav.map(([u, ...x]) => [u.startsWith('#') ? RUTAS.adultos[lang] + u : u, ...x]) }).replace(/href="#form"/g, `href="${RUTAS.adultos[lang]}#form"`).replace('<a href="/" hreflang', '<a href="/privacy" hreflang').replace('<a href="/en/" hreflang', '<a href="/en/privacy" hreflang');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(L.titulo)}</title>
<meta name="description" content="${esc(L.descripcion)}"/>
<script>document.documentElement.className='js'+(window.ReactNativeWebView?' en-app':'')</script>
<link rel="icon" type="image/png" href="/favicon-180.png"/>
<link rel="canonical" href="${url[lang]}"/>
<link rel="alternate" hreflang="es" href="${url.es}"/>
<link rel="alternate" hreflang="en" href="${url.en}"/>
<link rel="alternate" hreflang="x-default" href="${url.es}"/>
<meta property="og:title" content="${esc(L.titulo)}"/>
<meta property="og:description" content="${esc(L.descripcion)}"/>
<meta property="og:image" content="${og}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${url[lang]}"/>
<meta property="og:site_name" content="Triggui"/>
<meta name="theme-color" content="#0B0F1A"/>
<link rel="preload" as="font" type="font/woff2" href="/letra/fraunces.woff2" crossorigin/>
<link rel="stylesheet" href="/sitio.css"/>
<script src="/sitio.js" defer></script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="adultos">
${cab}
<main class="ancho hoja-legal">
<a class="volver" href="https://app.triggui.com/" onclick="if(history.length>1){history.back();return false}"><span aria-hidden="true">‹</span> ${lang === 'en' ? 'Back' : 'Volver'}</a>
<h1>${esc(L.h1)}</h1><p class="entrada">${esc(L.entrada)}</p><p class="bajo">${esc(L.fecha)}</p><nav class="indice">${L.indice.map(([u, t]) => `<a class="liga" href="${u}">${esc(t)}</a>`).join('')}</nav>
${L.partes.map(([id, h, xs]) => `<section id="${id}"><h2>${esc(h)}</h2>${xs.map(([t, c, ancla]) => `<h3${ancla ? ` id="${ancla}"` : ''}>${esc(t)}</h3>${c}`).join('')}</section>`).join('\n')}
</main>
${pie('adultos', lang)}
<script>if(window.ReactNativeWebView){document.querySelector('h1').textContent=document.title=document.querySelector('#privacidad h2').textContent;document.querySelectorAll('.hoja-legal section a[href]').forEach(function(a){a.removeAttribute('href')})}</script>
</body>
</html>
`;
}
