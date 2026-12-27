/* 🧩 piezas.js · Lo que el sitio dibuja con los libros: la tarjeta, el riel, el mensaje de WhatsApp y la Espiral. Una sola copia para
   quien construye las páginas (scripts/construye.mjs) y para el teléfono de quien las abre (sitio.js): así, lo que se publica y lo que
   se refresca cada lunes y cada jueves son lo mismo. Los datos son los de app.triggui.com/vitrina.json (triggui-app, scripts/vitrina.mjs) y
   los de la pregunta de la semana, app.triggui.com/puertas-sitio.json, -en, -kids y -kids-en (triggui-app, scripts/puertas/arma.mjs). */
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.TGPiezas = fabrica(); })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* [[resaltado]] del libro y *negritas* de WhatsApp, ya escapado lo demás */
  /* Un resalte no deja una palabrita sola en su renglón: la primera, si es corta, va con la que sigue, y la última, con la de antes. Igual que en la app. */
  function resaltes(t) { return esc(t).replace(/\[\[(.*?)\]\]/g, function (_, s) { return '<mark>' + s.replace(/^(\S{1,3}) /, '$1\u00a0').replace(/ (\S{1,8})$/, '\u00a0$1') + '</mark>'; }); }
  function renglones(t) { return esc(t).replace(/\*([^*]+)\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>'); }
  function voz(l, lang) { return l[lang] || l.es; }

  /* La tarjeta, como llega: hoja blanca, la portada a la derecha, el autor, la idea con sus resaltes y su número. */
  function hoja(l, lang, T) {
    var v = voz(l, lang), t = v.tarjeta;
    return '<div class="tj-hoja"><img class="tj-portada" src="' + esc(l.portada.src) + '" width="' + l.portada.w + '" height="' + l.portada.h + '" alt="' + esc(T.portada + ' ' + v.titulo) + '" loading="lazy" decoding="async">' +
      '<h3>' + esc(t.titulo) + '</h3><p class="tj-autor">' + esc(l.autor) + '</p><p class="tj-texto">' + resaltes(t.uno) + ' ' + resaltes(t.dos) + '</p>' +
      (l.n ? '<p class="tj-num">' + esc(T.edicion) + ' <b>#' + l.n + '</b></p>' : '') + '</div>';
  }
  function tarjeta(l, lang, T) {
    var v = voz(l, lang);
    return '<article class="tj" style="--acento:' + l.acento + ';--resalte:' + l.resalte + ';--letra:' + l.tinta + '">' + hoja(l, lang, T) + '<div class="tj-pie">' +
      (v.melodia ? '<button class="tj-son" type="button" data-audio="' + esc(v.melodia.audio) + '" data-slug="' + esc(l.slug) + '" aria-label="' + esc(T.oir + ': ' + v.melodia.cancion) + '" aria-pressed="false">' + PLAY + '</button>' : '') +
      '<a class="tj-abrir" href="' + esc(v.url) + '" target="_blank" rel="noopener" data-e="riel_abrir">' + esc(T.abrir) + '</a></div></article>';
  }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ir" d="M8 5.2v13.6L19 12z"/><path class="alto" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>';
  function riel(libros, lang, T) { return libros.map(function (l) { return tarjeta(l, lang, T); }).join(''); }

  /* El mensaje de la semana, palabra por palabra el de WhatsApp (triggui-app, apps-script/Triggui WhatsApp.js: WA_PLANTILLAS). */
  function hora(contesta) { return '<span class="wm-hora">' + (contesta ? '9:42' : '9:41') + '</span>'; }   // lo que contesta va después de tu toque (9:42)
  function toques(lista) { return '<div class="wm-toques">' + lista.map(function (x) { return '<button type="button" data-accion="' + x[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 8V4l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z"/></svg>' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  function mensaje(l, lang, D) {
    var v = voz(l, lang), orden = ['tarjeta', 'melodia', 'video'].filter(function (a) { return v.botones[a] && (a !== 'melodia' || v.melodia) && (a !== 'video' || v.video); });
    return '<div class="wm-grupo"><div class="wm wm-el"><img src="' + esc(v.og) + '" width="1200" height="630" alt="' + esc(v.titulo) + '" decoding="async"><p>' + esc(D.semana) + '<strong>' + esc(v.titulo) + '</strong><br>' + esc(v.frases[0]) + '</p><p>' + esc(D.abre) +
      '<a href="' + esc(v.url) + '" target="_blank" rel="noopener" data-e="demo_liga">https://' + esc(v.corta) + '</a></p><p class="wm-resto"><button type="button" class="wm-mas" aria-expanded="false">' + esc(D.mas) + '</button><span hidden>' + esc(D.salida) + '</span></p><p class="wm-pie">' + esc(D.pie) + hora() + '</p></div>' +
      toques(orden.map(function (a) { return [a, v.botones[a]]; })) + '</div>';
  }

  /* 🚪 La pregunta de la semana (C1036), palabra por palabra la de WhatsApp (triggui-app, apps-script/Triggui Puertas.js, puDefinicion_) y lo que contesta
     api/wa.js (armarCerrado, armarHoja y yaLeToco), para adultos y para Kids, en los dos idiomas: las palabras de cada uno están en fuente/textos.mjs (demo.pregunta). q: { k, q, t: [3], e: [3] }; el libro: [slug, título, autor, frase, imagen, páginas], como vienen en puertas-sitio.json. */
  var APP = 'https://app.triggui.com/';
  function pregunta(q, D) {
    return '<div class="wm-grupo" data-pregunta="' + esc(q.k) + '"><div class="wm wm-el"><img src="' + APP + 'lunes/' + D.pregunta.de + esc(q.k) + '.jpg" width="1200" height="628" alt="' + esc(q.t.join(', ')) + '" decoding="async">' + (D.pregunta.hola + q.q + '\n\n' + D.pregunta.toca).split('\n\n').map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') +
      '<p class="wm-resto"><button type="button" class="wm-mas" aria-expanded="false">' + esc(D.mas) + '</button><span hidden>' + esc(D.pregunta.salida) + '</span></p><p class="wm-pie">' + esc(D.pregunta.pie) + hora() + '</p></div>' +
      toques(q.t.map(function (x, i) { return ['p' + (i + 1), x]; })) + '</div>';
  }
  function deQuien(b, D) { return '*' + b[1] + '*' + (b[2] ? D.de + b[2] : ''); }
  /* Abre tu libro (C1059): su libro llega cerrado y pregunta dónde abrirlo (armarCerrado); el segundo toque trae esa página, con un botón que la abre en la app (armarHoja).
     b[5], solo si no son la 1, la 2 y la 4: las páginas donde se puede abrir. En este chat son las 9:42, así que contesta lo de la mañana. */
  function deHoja(b, h, D) { return 'https://triggui.com/api/hoja?b=' + b[0] + '&p=' + h + (D.pregunta.ruta ? '&i=en' : '') + (D.pregunta.de ? '&k=1' : '') + (h ? '' : '&c=1'); }
  function cerrado(q, n, b, D) {
    var h = b[5] || [1, 2, 4], l = D.pregunta.lugares, t = h.length > 2 ? l : [l[0], l[2]];
    return globo(deHoja(b, 0, D), renglones((q.e[n - 1] ? q.e[n - 1] + ' ' : '') + D.pregunta.cerrado), toques(h.map(function (x, i) { return ['h' + x, t[i]]; })));
  }
  function suHoja(b, h, D) {
    return globo(deHoja(b, h, D), renglones(D.pregunta.toco + deQuien(b, D) + '.\n\n' + D.pregunta.manda), liga(D.pregunta.abre, APP + D.pregunta.de + '?libro=' + b[0] + '&hoja=' + h + '&de=sitio&lang=' + (D.pregunta.ruta ? 'en' : 'es') + '&utm_source=triggui&utm_medium=sitio&utm_campaign=pregunta', ' data-e="demo_libro"'));
  }
  function unoPorLunes(b, D) { return globo('', renglones(D.pregunta.uno[0] + deQuien(b, D) + D.pregunta.uno[1])); }
  /* La de esta semana: la del calendario y, cuando se acaba, la que sigue en la lista. Antes del primer lunes, la primera (es la que viene). */
  function deLaSemana(S, hoy) {
    var d = new Date(hoy); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    var l = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), c = S.calendario, claves = Object.keys(S.puertas), k = c[0].puerta;
    if (l > c[0].lunes) { var f = c.filter(function (x) { return x.lunes === l; })[0]; k = f ? f.puerta : claves[Math.round((Date.parse(l) - Date.parse(c[0].lunes)) / 6048e5) % claves.length]; }
    return { k: k, q: S.puertas[k][0], t: S.puertas[k][1], e: S.puertas[k][2] };
  }

  /* Lo que contesta el chat después de cada toque: lo mismo que manda api/wa.js (armarPieza y seguir), con sus mismos botones. */
  function semilla(t) { var h = 0; Array.from(String(t)).forEach(function (c) { h = ((h << 5) - h + c.codePointAt(0)) | 0; }); return Math.abs(h); }
  function mia(texto) { return '<div class="wm wm-yo"><p>' + esc(texto) + '<span class="wm-hora">9:42 <i>✓✓</i></span></p></div>'; }
  function globo(imagen, cuerpo, boton, ancho, alto) {
    return '<div class="wm-grupo"><div class="wm wm-el">' + (imagen ? '<img src="' + esc(imagen) + '" width="' + (ancho || 1200) + '" height="' + (alto || 630) + '" alt="" decoding="async">' : '') + (cuerpo ? '<p>' + cuerpo + hora(true) + '</p>' : '') + '</div>' + (boton || '') + '</div>';
  }
  function liga(texto, url, extra) { return '<div class="wm-toques"><a href="' + esc(url) + '" target="_blank" rel="noopener"' + (extra || '') + '>' + esc(texto) + '</a></div>'; }
  function pieza(l, lang, accion, D, T) {
    var v = voz(l, lang), m = v.melodia, x = v.video;
    if (accion === 'tarjeta') return '<div class="wm-grupo"><div class="wm wm-el wm-tj" style="--acento:' + l.acento + ';--resalte:' + l.resalte + ';--letra:' + l.tinta + '">' + hoja(l, lang, T) + '<p>' + esc(v.frases[1]) + hora(true) + '</p></div></div>';
    if (accion === 'melodia') return globo(m.imagen, renglones('🎧 *' + m.cancion + '*\n' + m.artista + (m.pie ? '\n\n' + m.pie : '')), '<div class="wm-toques"><button type="button" class="wm-oye" data-audio="' + esc(m.audio) + '" data-slug="' + esc(l.slug) + '" data-si="' + esc(D.pausa) + '" data-no="' + esc(D.escucha) + '">' + esc(D.escucha) + '</button></div>');
    if (accion === 'video') return globo(x.imagen, renglones('🎬 *' + x.titulo + '*\n' + [x.canal, x.minutos ? x.minutos + D.min : ''].filter(Boolean).join(', ') + (x.pie ? '\n\n' + x.pie : '')), liga(D.ver, x.url, ' data-e="demo_video"'));
    return globo('', renglones('📖 *' + v.titulo + '*' + (l.autor ? D.de + l.autor : '') + '.\n\n' + D.libro), liga(D.consigue, v.url, ' data-e="demo_libro"'));
  }
  function sigue(l, lang, accion, vistas, D, lista) {
    var v = voz(l, lang), hay = { tarjeta: true, melodia: !!v.melodia, video: !!v.video && !!(lista.video || []).length, libro: true };
    var faltan = ['tarjeta', 'melodia', 'video', 'libro'].filter(function (a) { return hay[a] && vistas.indexOf(a) < 0; });
    if (!faltan.length) return '';
    var frase = { tarjeta: v.frases[2], melodia: v.frases[3], video: v.mas.video, libro: v.mas.libro }[accion];
    return '<div class="wm-grupo"><div class="wm wm-el"><p>' + (frase ? esc(frase) + '<br><br>' : '') + esc(D.sigue[accion]) + hora(true) + '</p></div>' +
      toques(faltan.slice(0, 3).map(function (a) { return [a, lista[a][semilla(l.slug + a) % lista[a].length]]; })) + '</div>';
  }

  /* La Espiral: las portadas sobre una espiral logarítmica, de la más nueva (afuera) a la más vieja (adentro). El tamaño de cada
     una va con su distancia al centro, así que nunca se enciman; la línea que las une se dibuja con la misma cuenta. */
  var ESP = { r: 40, b: 0.13, paso: 0.56, inicio: -0.5, k: 0.41 };
  function punto(a) { var r = ESP.r * Math.exp(-ESP.b * a), t = ESP.inicio + a; return { r: r, x: 50 + r * Math.cos(t), y: 50 + r * Math.sin(t) }; }
  function espiral(lista, lang) {
    var n = lista.length, linea = '', fin = (n - 1) * ESP.paso + 5.2, a, p;
    for (a = -0.35; a <= fin; a += 0.12) { p = punto(a); linea += (linea ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2); }
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="' + linea + '"/></svg>' + lista.map(function (b, i) {
      var q = punto(i * ESP.paso), t = lang === 'en' ? b.en : b.t;
      return '<a href="' + esc(b.u + (lang === 'en' ? 'en/' : '')) + '" target="_blank" rel="noopener" data-e="espiral_portada" title="' + esc(t) + '" style="left:' + q.x.toFixed(2) + '%;top:' + q.y.toFixed(2) + '%;width:' + (q.r * ESP.k).toFixed(2) + '%;--i:' + (n - i) + '"><img src="' + esc(b.s) + '" alt="' + esc(t) + '" width="640" height="960" loading="lazy" decoding="async"></a>';
    }).join('');
  }
  return { esc: esc, pregunta: pregunta, cerrado: cerrado, suHoja: suHoja, unoPorLunes: unoPorLunes, deLaSemana: deLaSemana, tarjeta: tarjeta, riel: riel, mensaje: mensaje, mia: mia, pieza: pieza, sigue: sigue, espiral: espiral, semilla: semilla, renglones: renglones, resaltes: resaltes };
});
