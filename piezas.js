/* 🧩 piezas.js · Lo que el sitio dibuja con los libros: la tarjeta, el riel, el mensaje de WhatsApp y la Espiral. Una sola copia para
   quien construye las páginas (scripts/construye.mjs) y para el teléfono de quien las abre (sitio.js): así, lo que se publica y lo que
   se refresca cada lunes y cada jueves son lo mismo. Los datos son los de app.triggui.com/vitrina.json (triggui-app, scripts/vitrina.mjs) y
   los de muestra.json, doce libros de los que abren los lunes (triggui-app, scripts/hojas/lunes.txt). */
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.TGPiezas = fabrica(); })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* [[resaltado]] del libro, ya escapado lo demás */
  /* Un resalte no deja una palabrita sola en su renglón: la primera, si es corta, va con la que sigue, y la última, con la de antes. Igual que en la app. */
  function resaltes(t) { return esc(t).replace(/\[\[(.*?)\]\]/g, function (_, s) { return '<mark>' + s.replace(/^(\S{1,3}) /, '$1\u00a0').replace(/ (\S{1,8})$/, '\u00a0$1') + '</mark>'; }); }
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

  /* 📖 «Te abrí un libro» (C1090): el mensaje del lunes, palabra por palabra el que sale por WhatsApp (triggui-app, apps-script/Triggui Puertas.js; api/wa.js, armarPagina), y adentro del teléfono, su cuento, con las
     medidas de la app (triggui-app, scripts/libro/libro.css). Un libro de muestra.json: s, su nombre; c, sus colores; d, dibujitos; p, páginas; e, la frase del final; t, título; a, autor; i y z, su portada; h, papel y tinta. */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function luz(c) { c = c.map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function conBlanco(c) { return 1.05 / (luz(c) + .05); }
  /* Un color y su letra, y en qué orden salen: `acomoda` y `orden`, de la app. */
  function acomoda(h) { var v = rgb(h), i; if (conBlanco(v) < 3.1) return [h, '#000000']; for (i = 0; i < 30 && conBlanco(v) < 4.55; i++) v = v.map(function (q) { return Math.floor(q * .98); }); return ['#' + v.map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join(''), '#ffffff']; }
  function orden(c, k, n) { var r = [0, 1, 2, 3].filter(function (i) { return i !== k; }).sort(function (a, b) { return luz(rgb(c[b])) - luz(rgb(c[a])); }); return [k].concat(n > 3 ? r : n > 2 ? [r[0], r[2]] : [r[2]]).slice(0, n); }
  /* 📐 La puntita doblada de cada página, como en la app: r, el revés de la hoja; s, el color de la que sigue (C1094). */
  function reves(h) { return '#' + rgb(h).map(function (x) { return ('0' + Math.round(x + (255 - x) * .26).toString(16)).slice(-2); }).join(''); }
  function talla(t) { var n = t.replace(/\*/g, '').length; return n <= 26 ? 'corta' : n <= 46 ? 'media' : n > 70 ? 'larga' : ''; }
  function subraya(t) { return esc(t).replace(/\*([^*]+)\*/, '<mark>$1</mark>').replace(/\n/g, ' <br>'); }
  function mensaje(b, D) {
    return '<div class="wm-grupo"><div class="wm wm-el"><img src="https://triggui.com/api/hoja?b=' + b.s + '&amp;p=2' + D.mas + '&amp;v=3" width="1200" height="630" alt="' + esc(b.p[0].replace(/\s/g, ' ')) + '" decoding="async"><p>' + esc(D.dice) + '</p><p class="wm-pie">' + esc(D.pie) + '<span class="wm-hora">9:41</span></p></div>' +
      '<div class="wm-toques"><button type="button" data-pasa="' + b.s + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14zM5 5h6v2H7v10h10v-4h2v6H5z"/></svg>' + esc(D.boton) + '</button></div></div>';
  }
  function libro(b, D) {
    var n = b.p.length, o = orden(b.c, 1, n), papel = b.h || ['#F4EFE4', '#1A1712'], pasos = '';
    for (var i = 0; i <= n; i++) pasos += '<span class="tl-paso"></span>';
    return '<div class="tl" role="group" aria-label="' + esc(D.rollo) + '"><div class="tl-rollo" tabindex="0"><div class="tl-tomo">' + b.p.map(function (t, i) {
      var c = acomoda(b.c[o[i]]); return '<section class="tl-p" style="--f:' + c[0] + ';--t:' + c[1] + ';z-index:' + (n - i + 1) + ';--r:' + reves(c[0]) + ';--s:' + (i < n - 1 ? acomoda(b.c[o[i + 1]])[0] : papel[0]) + '"><i aria-hidden="true">' + b.d[i].replace(/\uFE0F/g, '') + '</i><p class="' + talla(t) + '"' + (b.q && b.q[i] ? ' style="font-size:' + b.q[i] + 'cqw"' : '') + '>' + subraya(t) + '</p><b aria-hidden="true">' + (i + 1) + '</b></section>';
    }).join('') + '<section class="tl-p tl-fin" style="--f:' + papel[0] + ';--t:' + papel[1] + ';z-index:1"><img src="' + esc(b.i) + '" width="' + b.z[0] + '" height="' + b.z[1] + '" alt="' + esc(D.portada + ' ' + b.t) + '" decoding="async"><p class="tl-e">' + subraya(b.e) + '</p><p class="tl-q">' + esc(b.t) + (b.a ? '<small>' + esc(b.a) + '</small>' : '') + '</p><a class="bt bt-p" href="#form" data-e="demo_cta">' + esc(D.fin_cta) + '</a><button type="button" class="tl-otro">' + esc(D.otro) + '</button><p class="tl-nota">' + esc(D.nota) + '</p></section></div>' + pasos +
      '</div><button type="button" class="tl-cierra" aria-label="' + esc(D.cierra) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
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
  return { esc: esc, tarjeta: tarjeta, riel: riel, mensaje: mensaje, libro: libro, acomoda: acomoda, orden: orden, talla: talla, espiral: espiral, resaltes: resaltes };
});
