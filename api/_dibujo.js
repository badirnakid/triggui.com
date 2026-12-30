// 📖 _dibujo.js · el libro cerrado, dibujado. Es la copia, letra por letra, de scripts/libro/dibujo.js de triggui-app: aquí no se edita nada; se cambia allá y se vuelve a traer con
// node scripts/trae-dibujo.mjs. La cuida scripts/prueba-hoja.mjs.
/* 📖 EL LIBRO CERRADO, DIBUJADO (C1059, 27 de diciembre de 2026). Un libro visto por el canto: sus hojas, pintadas en cuatro partes con sus cuatro colores, y se apartan bajo el dedo.
   Es el mismo dibujo en la app, en el WhatsApp, en el correo y en la liga que se manda: vive en scripts/libro/dibujo.js y triggui.com lleva una copia (la cuida su prueba).
   Dibuja sobre cualquier lienzo 2D. l: {c: sus cuatro colores, kids}; m: {W, cx, y0, h, w0, w1, chispa}, la medida; e: {o: qué tan apartadas van las hojas; u, v: dónde está el dedo;
   ab: qué tan abierto va; leidas: las partes que ya se leyeron; tinta: hasta dónde llegó la pintura del canto}. Contesta {fx, fy, p0, pw}: por dónde se abre. */
var LibroDibujo = (function () {
  'use strict';
  var F = (1 + Math.sqrt(5)) / 2, HOJAS = 112, azar = [], i;
  for (i = 0; i < HOJAS; i++) { var z = Math.sin(i * 127.1 + 11.7) * 43758.5453; azar.push(z - Math.floor(z)); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mez(a, b, t) { return a.map(function (x, i) { return x + (b[i] - x) * t; }); }
  function css(c, a) { return 'rgba(' + c.map(function (x) { return Math.round(x); }).join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
  function luz(c) { var f = function (v) { return (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }
  function suave(t) { return t * t * (3 - 2 * t); }
  function tope(x, a, b) { return Math.max(a, Math.min(b, x)); }
  var BLANCO = [255, 255, 255], NEGRO = [0, 0, 0], HUESO = [236, 230, 216], SIN = [58, 58, 66];
  /** En cuál de las cuatro partes cae u (0, la primera hoja; 1, la última). */
  function parte(u) { return tope(Math.floor(u * 4), 0, 3); }
  /** El color de la hoja que está en u, con la unión entre partes difuminada. */
  function tinte(cs, u) { var k = parte(u), f = u * 4 - k, m = .13; if (f > 1 - m && k < 3) return mez(cs[k], cs[k + 1], suave((f - 1 + m) / (2 * m))); if (f < m && k) return mez(cs[k - 1], cs[k], suave(.5 + f / (2 * m))); return cs[k]; }
  var guardados = {}, cuantos = 0;
  /** El color de cada hoja: el de su parte, con su grano; descolorida si ya se leyó, y sin pintar si la pintura todavía no llega. */
  function hojasDe(cs, leidas, tinta, kids) {
    var llave = cs.join() + '|' + leidas.join('') + '|' + Math.round(tinta * 60) + (kids ? 'k' : ''); if (guardados[llave]) return guardados[llave];
    if (++cuantos > 160) { guardados = {}; cuantos = 0; }
    return (guardados[llave] = azar.map(function (z, i) {
      var n = (i + .5) / HOJAS, leida = leidas.indexOf(parte(n)) >= 0, c = kids ? cs[parte(n)] : tinte(cs, n);
      if (leida) c = mez(c, kids ? BLANCO : HUESO, kids ? .74 : .62);
      if (tinta < 1) c = mez(kids ? BLANCO : SIN, c, tope((tinta * 1.25 - n) * 4 + 1, 0, 1));
      if (!kids) { c = mez(c, z > .5 ? BLANCO : NEGRO, Math.abs(z - .5) * .26); c = mez(c, NEGRO, .16 * (1 - Math.abs(2 * n - 1))); }
      return [c, css(c)];
    }));
  }
  function caja(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function pinta(g, l, m, e) {
    e = e || {};
    var kids = !!l.kids, cs = l.c.map(rgb), W = m.W, y0 = m.y0, h = m.h, cx = m.cx === undefined ? W / 2 : m.cx, ab = e.ab || 0, u = e.u === undefined ? .5 : e.u, v = e.v === undefined ? .5 : e.v, leidas = e.leidas || [], tinta = e.tinta === undefined ? 1 : e.tinta;
    var ap = suave(e.o || 0), tapa = Math.max(kids ? 8 : 6, h * (kids ? .036 : .024)), w = m.w0 + (m.w1 - m.w0) * ap, fuga = ab * ab * (3 - 2 * ab), izq = cx - w / 2 - fuga * W * .8, der = cx + w / 2 + fuga * W * .8, A = m.w1 * .135 * ap + fuga * W * .95, L = m.w1 * .15 + fuga * W;
    var p0 = izq + tapa, pw = der - izq - 2 * tapa, fx = p0 + u * pw, y1 = y0 + h, fy = y0 + v * h, kt = .82 - .5 * v, kb = .32 + .5 * v, base = cs.slice().sort(function (a, b) { return luz(a) - luz(b); })[0], pasta = kids ? cs[2] : mez(cs[2], NEGRO, .12), s, q, n;
    if (tinta < 1) { var falta = 1 - suave(tinta); pasta = mez(pasta, kids ? BLANCO : SIN, falta); base = mez(base, NEGRO, falta * .6); }
    var orla = Math.max(2.2, h * .0085), hojas = hojasDe(cs, leidas, tinta, kids), gr = Math.max(1, pw / HOJAS * .94);
    g.save(); g.globalAlpha = 1 - suave(tope((ab - .55) / .45, 0, 1)); g.lineJoin = 'round';
    // la sombra en la mesa
    var ys = y1 + h * .035;
    if (kids) { g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.ellipse(cx, ys + h * .012, (der - izq) * .56, h * .036, 0, 0, 7); g.fill(); }
    else { s = g.createRadialGradient(cx, ys, 0, cx, ys, w * .72); s.addColorStop(0, 'rgba(0,0,0,.75)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, ys * .93); g.scale(1, .07); g.fillStyle = s; g.fillRect(cx - W, y1 - w, 2 * W, 2 * w + h); g.restore(); }
    // el listón
    var lx = p0 + pw * .7 + A * .25, ly = y1 - 2, la = Math.max(5, h * (kids ? .03 : .02)), ll = h * .115; g.fillStyle = css(tinta < 1 ? mez(kids ? BLANCO : SIN, cs[1], suave(tinta)) : kids ? cs[1] : mez(cs[1], NEGRO, .08));
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + la, ly); g.lineTo(lx + la * 1.35, ly + ll); g.lineTo(lx + la * .75, ly + ll - la * .7); g.lineTo(lx + la * .1, ly + ll); g.closePath(); g.fill(); if (kids) { g.strokeStyle = '#000'; g.lineWidth = orla * .8; g.stroke(); }
    // las pastas
    var ceja = h * .018; [[izq, 1], [der - tapa, -1]].forEach(function (t) {
      var x = t[0], d = t[1], r = tapa * .5;
      if (kids) g.fillStyle = css(pasta); else { q = g.createLinearGradient(x, 0, x + tapa, 0); q.addColorStop(d > 0 ? 0 : 1, css(mez(pasta, BLANCO, .22))); q.addColorStop(d > 0 ? 1 : 0, css(mez(pasta, NEGRO, .35))); g.fillStyle = q; }
      caja(g, x, y0 - ceja, tapa, h + 2 * ceja, d > 0 ? [r, 1, 1, r] : [1, r, r, 1]); g.fill();
    });
    // adentro: donde se apartan, se ve el papel y su luz
    var holgura = function (sitio) { return fuga + (1 - fuga) * (1 - Math.exp(-Math.max(0, sitio) / (m.w1 * .07))); };
    g.fillStyle = kids ? css(mez(mez(base, BLANCO, .3), NEGRO, .1)) : css(mez(base, NEGRO, .55)); g.fillRect(p0, y0, pw, h);
    if (A > 1) {
      var cen = tinte(cs, u), boca = function (d, a, b) {
        var B = A * holgura(d < 0 ? fx - p0 : p0 + pw - fx);   // cerca de una pasta hay menos lugar: el papel no se asoma más que sus hojas
        if (kids) g.fillStyle = b; else { q = g.createLinearGradient(fx, 0, fx + d * B * 1.15, 0); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; }
        g.beginPath(); g.moveTo(fx, y0); g.lineTo(fx, y1); g.lineTo(fx + d * B * kb, y1); g.quadraticCurveTo(fx + d * B * 1.32, fy, fx + d * B * kt, y0); g.closePath(); g.fill();
      };
      boca(-1, css(mez(cen, [120, 104, 82], .55)), kids ? '#F1ECDD' : '#FFFDF6'); boca(1, css(mez(cen, [120, 104, 82], .4)), kids ? '#FFFDF4' : '#FBF6EA');
      if (kids) { g.strokeStyle = '#000'; g.lineWidth = orla * .7; g.beginPath(); g.moveTo(fx, y0); g.lineTo(fx, y1); g.stroke(); }
    }
    // las hojas, una por una
    var suelta = null; try { suelta = typeof Path2D === 'function' ? new Path2D() : null; } catch (x) {} var paso = kids ? 8 : 3; g.lineCap = 'butt';
    var hoja = function (k) {
      n = (k + .5) / HOJAS; var x = p0 + n * pw, d = x - fx, lado = d < 0 ? -1 : 1, cerca = Math.exp(-Math.abs(d) / L), emp = lado * A * cerca * holgura(lado < 0 ? x - p0 : p0 + pw - x), t = kids ? 0 : (azar[(k * 7) % HOJAS] - .5) * 1.6;
      return { x: x, emp: emp, cerca: cerca, t: t, quieta: Math.abs(emp) < .35 };
    }, traza = function (p, a) { p.moveTo(a.x + a.emp * kt, y0 + a.t); if (a.quieta) p.lineTo(a.x + a.emp * kb, y1 + a.t); else p.quadraticCurveTo(a.x + a.emp * 1.32, fy, a.x + a.emp * kb, y1 + a.t); };
    for (var k = 0; k < HOJAS; k++) {
      var a = hoja(k), luces = kids ? 0 : a.cerca * ap * .34; g.strokeStyle = luces > .02 ? css(mez(hojas[k][0], BLANCO, luces)) : hojas[k][1]; g.lineWidth = kids ? gr * 1.7 : gr * (1 + a.cerca * ap * .15);
      g.beginPath(); traza(g, a); g.stroke(); if (suelta && k % paso === (kids ? 4 : 0)) traza(suelta, a);
    }
    if (suelta) { g.strokeStyle = kids ? 'rgba(0,0,0,.34)' : 'rgba(0,0,0,.2)'; g.lineWidth = kids ? Math.max(1, orla * .36) : .6; g.stroke(suelta); }
    if (kids) {
      // la orilla negra: donde se abre, arriba, abajo y las dos pastas
      g.strokeStyle = '#000'; g.lineWidth = orla;
      if (A > 1) { g.beginPath(); var j = tope(Math.ceil(u * HOJAS - .5), 1, HOJAS - 1); traza(g, hoja(j - 1)); traza(g, hoja(j)); g.stroke(); }
      g.beginPath(); g.moveTo(p0, y0); g.lineTo(p0 + pw, y0); g.moveTo(p0, y1); g.lineTo(p0 + pw, y1); g.stroke();
      [[izq, 1], [der - tapa, -1]].forEach(function (t) { var r = tapa * .5; caja(g, t[0], y0 - ceja, tapa, h + 2 * ceja, t[1] > 0 ? [r, 1, 1, r] : [1, r, r, 1]); g.stroke(); });
      // las rayitas de sorpresa, como en un cómic
      if (ap > .05 && fuga < .5 && m.chispa !== 0) { g.lineCap = 'round'; g.globalAlpha *= ap * (1 - fuga * 2); var ch = m.chispa || h * .086, ry = y0 - 8 - h * .02 - ch / 2; [-1.62, -1, 1, 1.62].forEach(function (an) { var r0 = ch * .82, r1 = r0 + ch * .34 * ap; g.beginPath(); g.moveTo(fx + Math.sin(an) * r0, ry - Math.cos(an) * r0); g.lineTo(fx + Math.sin(an) * r1, ry - Math.cos(an) * r1); g.stroke(); }); }
    } else {
      // la luz que sale de adentro y sube hacia la palabra
      if (A > 1 && fuga < .5) {
        var ce = mez(tinte(cs, u), [255, 250, 235], .55), al = ap * (1 - fuga * 2); g.globalCompositeOperation = 'screen'; q = g.createRadialGradient(fx, fy, 0, fx, fy, h * .5); q.addColorStop(0, css(ce, .62 * al)); q.addColorStop(.35, css(ce, .22 * al)); q.addColorStop(1, css(ce, 0)); g.fillStyle = q; g.fillRect(p0, y0, pw, h);
        q = g.createLinearGradient(0, y0, 0, y0 - h * .3); q.addColorStop(0, css(ce, .5 * al)); q.addColorStop(1, css(ce, 0)); g.fillStyle = q; var Ai = A * holgura(fx - p0), Ad = A * holgura(p0 + pw - fx);
        g.beginPath(); g.moveTo(fx - Ai * kt * 1.02, y0); g.lineTo(fx - Ai * kt * 1.02 - A * 1.2, y0 - h * .3); g.lineTo(fx + Ad * kt * 1.02 + A * 1.2, y0 - h * .3); g.lineTo(fx + Ad * kt * 1.02, y0); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
      }
      // la luz de los bloques de la app, de arriba a la izquierda
      s = g.createRadialGradient(p0 + pw * .25, y0 + h * .08, 0, p0 + pw * .25, y0 + h * .08, h * .62); s.addColorStop(0, 'rgba(255,255,255,' + .26 * (1 - fuga) + ')'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(p0, y0, pw, h);
    }
    g.restore(); return { fx: fx, fy: fy, p0: p0, pw: pw };
  }
  /** Un color que se lee sobre negro. */
  function claro(h) { var c = rgb(h); for (var i = 0; i < 24 && luz(c) < .38; i++) c = mez(c, BLANCO, .1); return css(c); }
  /** Las palabras chicas se quedan con la que sigue: un renglón nunca acaba en «de» ni en «the». */
  var LIGERA = /^(a|al|con|de|del|e|el|en|la|las|le|les|lo|los|más|me|mi|mis|ni|no|nos|o|para|por|que|se|sí|si|sin|su|sus|te|tu|tus|u|un|una|unas|unos|y|ya|an|and|as|at|but|by|for|from|he|her|his|i|if|in|is|it|its|my|not|of|on|or|our|she|so|that|the|their|they|to|up|was|we|with|you|your)$/i;
  /** Otras que piden la que sigue («cada noche», «muy bien», «como de niño», «dos patos»), las que juntan («es el mapa») y cómo acaba un verbo: ahí sí se puede cortar antes. */
  var PIDE = /^(cada|muy|tan|mucho|mucha|muchos|muchas|poco|poca|pocos|pocas|casi|solo|otro|otra|otros|otras|mismo|misma|gran|buen|primer|este|esta|estos|estas|ese|esa|esos|esas|nuestro|nuestra|cuántos|cuántas|cuánto|cuánta|qué|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cien|mil|como|cómo|cuando|donde|dónde|mientras|porque|quien|aunque|hasta|desde|entre|sobre|hacia|durante|contra|each|every|all|very|too|this|these|those|no|other|same|two|three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand|how|what|when|where|while|who|which|because|until|into|about|over|under|after|before|during|between|through|across|than|like|only|just|can|could|would|should|did|does|had|has|have|been|never|always|still)$/i;
  var TODO = /^(todo (el|lo|un|este|ese|mi|tu|su)|toda (la|una|esta|esa|mi|tu|su)|todos (los|sus|mis|tus|estos|esos)|todas (las|sus|mis|tus|estas|esas)|uno que|nada más|más (de|que|bien)|(mejor|peor) que|igual de)$/i;
  var SUELTA = /^(ti|mí|él|ella|ellos|eso|esto|ahí|aquí|ayer|hoy|siempre|nunca|también|tampoco|después|entonces|it|him|them|then|now|today|again)$/i, CUELGA = /^(up|down|off|out|away|back|it|him|them|us)$/i, TRAS = /^(poco|poca|pocos|pocas|mucho|mucha|muchos|muchas|mismo|misma|casi|solo|only|just|still|always|never)$/i;
  var JUNTA = /^(es|era|eran|fue|son|soy|estoy|está|están|estaba|estaban|ser|hay|is|was|were|are|be|he's|she's|it's|they're|that's|there's|there|i'm|you're|we're|who's)$/i, VERBO = /.{2}(ó|é|aba|aban|ían?|aron|ieron|ando|iendo|[aei]r|arse|erse|irse|ed|ing)$/i, FIN = /[.;:?!…]["»”)]*$/;
  /** Los que van pegados a la de antes («un pez negro», «palomitas chicas»), y en inglés, «up» e «it» cuando cierran el verbo («woke up», «wrote it»): ahí se corta después, no antes. Igual «que sí» y «que no», cuando cierran la idea. */
  var VAPEGADO = /^((negr|blanc|roj|amarill|viej|viejit|nuev|pequeñ|chic|chiquit|famos|bonit|hermos|larg|flac|dorad|sencill|cansad|callad|tranquil|gastad|despostillad)[oa]s?|grandes?|enormes?|gris(es)?|azul(es)?|verdes?|elegantes?|feliz|felices|tristes?|mism[oa]s?)[.,:;]?$/i, EMPIEZA = /^(and|but|when|that|if|as|so|because|how|what|where|while|then|or|before|after|until|like|once)$/i;
  /** Un número va con lo que cuenta («ochenta años», «five minutes») y no se parte («cuarenta y cuatro», «a hundred and fifty»), y en inglés, «some grapes», «his own company», «the smallest one» (30 de diciembre de 2026). */
  function solo(p) { return String(p || '').replace(/[*.,:;!…]+/g, ''); }
  var NUMERO = /^(\d+|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci[a-zé]+|veint[a-zéóú]+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|[a-z]+cientos|mil|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(-[a-z]+)?|hundred|thousand)$/i, ALGO = /^(some|any|many|most|more|few|another|both|own)$/i, UNO = /^ones?[.,:;]?$/i;
  function cierra(a, b, antes) {
    if (/^(sí|no)$/i.test(a)) return /^que$/i.test(antes || '') && /^(a|con|de|en|para|por|sin|y)$/i.test(b);
    if (/^her$/i.test(a)) return LIGERA.test(b) || JUNTA.test(b) || EMPIEZA.test(b);
    return !!antes && !/[.,;:]$/.test(antes) && !EMPIEZA.test(antes) && (/^up$/i.test(a) || (/^it$/i.test(a) && ((LIGERA.test(b) && !JUNTA.test(b)) || /^(very|all|back|away|down|out|off)$/i.test(b))));
  }
  /** Los renglones de una página, para que se lea de corrido (29 de diciembre de 2026): se corta en la coma antes que a media idea, sin separar dos palabras que van juntas y sin dejar una sola en medio.
      w, las palabras; mide(texto), lo que ocupa con la letra a su tamaño; ancho, el de la caja; marca, [primera, última] palabra subrayada. Se prueban todos los cortes que caben, y la letra puede bajar
      hasta una séptima parte si con eso se lee mejor (y un poco más, si de otro modo quedaría mal). Contesta {t: el tamaño, de .7 a 1; r: [[desde, hasta], …]}, o null si no hay manera: una palabra no cabe. */
  function renglones(w, mide, ancho, marca) {
    var n = w.length, esp = mide(' '), m = w.map(mide), mejor = null, r = [], an = [], t, corte = w.map(function (a, j) {
      if (j === n - 1) return 0; var b = w[j + 1], c = FIN.test(a) ? -.35 : /,$/.test(a) ? -.22 : /^más$/i.test(a) && /^nada$/i.test(w[j - 1]) ? .05 : cierra(a, b, w[j - 1]) ? .1 : LIGERA.test(a) ? 2 : NUMERO.test(a) ? (LIGERA.test(b) && !(/^(y|and)$/i.test(b) && NUMERO.test(solo(w[j + 2]))) ? 0 : 1.1) : /^there$/i.test(a) && JUNTA.test(b) ? .7 : TODO.test(a + ' ' + b) ? .9 : PIDE.test(a) || (ALGO.test(a) && !LIGERA.test(b)) ? .55 : UNO.test(b) && !VERBO.test(a) ? .62 : JUNTA.test(a) ? .34 : CUELGA.test(b) ? .45 : VAPEGADO.test(b) ? .62 : /^her$/i.test(b) ? .18 : SUELTA.test(a) ? .08 : TRAS.test(b) ? .22 : /^(de|del|of)$/i.test(b) ? .14 : LIGERA.test(b) || PIDE.test(b) || TODO.test(b + ' ' + (w[j + 2] || '')) ? 0 : JUNTA.test(b) ? .06 : VERBO.test(b) ? .16 : .38;
      return c + (marca && j >= marca[0] && j < marca[1] ? .12 : 0);
    }), dentro = w.map(function (a, j) { return FIN.test(a) ? .75 : /,$/.test(a) ? .2 : /^(pero|cuando|porque|but|when|because)$/i.test(w[j + 1] || '') ? .12 : 0; });
    function califica() {
      var k = r.length, M = Math.max.apply(0, an), c = k * .06 + Math.max(0, k - 4) * .05 + (1 - t) * 2.5, i, j, x, solo;
      for (i = 0; i < k; i++) {
        x = 1 - an[i] / M; solo = r[i][1] - r[i][0] === 1; for (j = r[i][0]; j < r[i][1] - 1; j++) c += dentro[j];
        if (i === k - 1) { c += k > 1 ? x * x * .15 + (x > .65 ? .3 : 0) + (solo ? (x > .58 ? .25 : .08) : 0) : 0; continue; }
        j = r[i][1] - 1; c += corte[j] + x * x * (i ? .5 : .28) + (!i ? (solo && x > .6 ? .12 : 0) : solo ? (corte[j] < 0 ? .16 : x > .38 ? .8 : .08) : x > .5 ? .1 : 0);
      }
      if (!mejor || c < mejor.c - 1e-9) mejor = { c: c, t: t, r: r.map(function (q) { return q.slice(); }) };
    }
    function sigue(de, W) { for (var j = de, s = -esp; j < n; j++) { s += m[j] + esp; if (s > W || r.length > 6) return; r.push([de, j + 1]); an.push(s); if (j === n - 1) califica(); else sigue(j + 1, W); r.pop(); an.pop(); } }
    for (t = 1; t > .855 || (t > .7 && (!mejor || mejor.c > 1.8)); t -= .028) sigue(0, ancho / t);
    return mejor && { t: Math.round(mejor.t * 1000) / 1000, r: mejor.r };
  }
  /** Una línea con lo *subrayado* entre asteriscos. t: sin ellos; w: sus palabras; de: en qué letra empieza cada una; a y b: dónde va lo subrayado; marca: en qué palabras cae. */
  function linea(s) { var x = s.split('*'), t = x.join(''), a = x[0].length, b = a + (x[1] || '').length, w = t.split(' '), de = [], c = 0, marca = null; w.forEach(function (q, i) { de.push(c); if (b > a && c < b && c + q.length > a) marca = [marca ? marca[0] : i, i]; c += q.length + 1; }); return { t: t, w: w, de: de, a: a, b: b, marca: marca }; }
  return { F: F, LIGERA: LIGERA, renglones: renglones, linea: linea, HOJAS: HOJAS, azar: azar, rgb: rgb, mez: mez, css: css, luz: luz, suave: suave, tope: tope, parte: parte, tinte: tinte, claro: claro, pinta: pinta };
})();
export default LibroDibujo;
