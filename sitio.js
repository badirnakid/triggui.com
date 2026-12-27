/* ═══ SITIO ═══ Lo que comparten la portada y Kids, en español y en inglés. Una sola copia.
     1 · ANCLAS EXACTAS   cualquier liga a una parte de la página (#planes, #form, #espiral…) cae justo ahí.
     2 · EL ALTA          el formulario de la prueba: valida, manda y contesta la verdad (nunca dice «Listo» si no se pudo).
     3 · EL CHAT          el mensaje de esta semana, que contesta como el de WhatsApp (piezas.js, api/wa.js).
     4 · LOS LIBROS       el riel, las melodías y la Espiral; al abrir, trae los libros de esta semana (app.triggui.com/vitrina.json).
     5 · LO DEMÁS         el menú, los flotantes y lo que se le cuenta a Analytics.
   Pruebas: scripts/prueba-anclas.mjs, scripts/prueba-formularios.cjs y scripts/prueba-sitio.mjs. */
(function () {
  'use strict';
  var d = document, w = window, raiz = d.documentElement, P = w.TGPiezas;
  var calma = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var datos = null; try { datos = JSON.parse(d.getElementById('tg-datos').textContent); } catch (e) { /* sin datos: la página queda como se publicó */ }
  var ingles = /^en/i.test(raiz.lang || '');
  function u(x) { return new URLSearchParams(w.location.search).get(x) || ''; }
  function avisa(nombre, mas) { try { w.gtag('event', nombre, mas); } catch (e) { /* sin Analytics, nada se detiene */ } }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ─────────────────────────── 1 · ANCLAS EXACTAS ─────────────────────────── */
  var QUIETO = 1500;    // tras este tiempo sin que la página cambie de alto, el ancla se suelta
  var TOPE = 12000;     // y nunca se sostiene más que esto
  var SENALES = ['wheel', 'touchstart', 'pointerdown', 'mousedown', 'keydown'];   // la persona tomó el control
  var activa = null, viaje = null, librosListos = !datos || !w.fetch;   // hasta que llegan (o no) los libros de esta semana, la página puede crecer

  function blanco(hash) {
    if (!hash || hash.length < 2) return null;
    try { return d.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
  }
  function px(v) { return parseFloat(v) || 0; }
  function meta(el) {
    var y = el.getBoundingClientRect().top + w.pageYOffset - px(getComputedStyle(raiz).scrollPaddingTop) - px(getComputedStyle(el).scrollMarginTop);
    return Math.max(0, Math.min(Math.round(y), raiz.scrollHeight - w.innerHeight));
  }
  function pon(y) {     // sin animación, aunque la página tenga scroll-behavior: smooth
    var antes = raiz.style.scrollBehavior;
    raiz.style.scrollBehavior = 'auto';
    w.scrollTo(0, y);
    raiz.style.scrollBehavior = antes;
  }
  function suelta() {
    if (viaje) { viaje.vivo = false; viaje = null; raiz.style.scrollBehavior = ''; }
    if (!activa) return;
    if (activa.ro) activa.ro.disconnect();
    clearTimeout(activa.reloj); clearTimeout(activa.tope);
    SENALES.forEach(function (s) { w.removeEventListener(s, suelta, true); });
    w.removeEventListener('scroll', activa.vigila);
    activa = null;
  }
  /* Mientras la página termina de acomodarse, el destino se queda en su lugar. */
  function sosten(el) {
    suelta();
    var s = activa = { el: el, y: null };
    function acomoda() {
      if (activa !== s) return;
      var y = meta(el);
      if (Math.abs(w.pageYOffset - y) > 1) pon(y);
      s.y = y;
      clearTimeout(s.reloj);
      s.reloj = setTimeout(function () { if (activa !== s) return; if (d.readyState === 'complete' && librosListos && Math.abs(w.pageYOffset - meta(el)) <= 1) suelta(); else acomoda(); }, QUIETO);
    }
    s.vigila = function () {   // se movió sin que la página cambiara: fue la persona (la barra de desplazamiento, por ejemplo)
      if (d.readyState !== 'complete' || activa !== s) return;
      var y = meta(el);
      if (y === s.y && Math.abs(w.pageYOffset - y) > 8) suelta();
    };
    SENALES.forEach(function (n) { w.addEventListener(n, suelta, { capture: true, passive: true }); });
    w.addEventListener('scroll', s.vigila, { passive: true });
    if (w.ResizeObserver) { s.ro = new ResizeObserver(acomoda); s.ro.observe(d.body); }
    else s.ro = null;
    s.tope = setTimeout(function () { if (activa === s) suelta(); }, TOPE);
    acomoda();
  }
  /* Un toque en una liga de la misma página: viaje suave cuya meta se mueve con la página, y al llegar se sostiene. */
  function ve(el) {
    suelta();
    if (calma) { sosten(el); return; }
    var v = viaje = { vivo: true }, desde = w.pageYOffset, inicio = null;
    var dura = Math.min(900, 350 + Math.abs(meta(el) - desde) * 0.12);
    var para = function () { SENALES.forEach(function (n) { w.removeEventListener(n, para, true); }); if (v.vivo) suelta(); };
    SENALES.forEach(function (n) { w.addEventListener(n, para, { capture: true, passive: true }); });
    raiz.style.scrollBehavior = 'auto';
    function paso(t) {
      if (!v.vivo) return;
      if (inicio === null) inicio = t;
      var k = Math.min(1, (t - inicio) / dura), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      w.scrollTo(0, Math.round(desde + (meta(el) - desde) * e));
      if (k < 1) { w.requestAnimationFrame(paso); return; }
      SENALES.forEach(function (n) { w.removeEventListener(n, para, true); });
      v.vivo = false; viaje = null; raiz.style.scrollBehavior = '';
      sosten(el);
    }
    w.requestAnimationFrame(paso);
  }
  function comoEntro() {
    try { var n = w.performance.getEntriesByType('navigation')[0]; if (n && n.type) return n.type; } catch (e) {}
    try { return ['navigate', 'reload', 'back_forward'][w.performance.navigation.type] || 'navigate'; } catch (e) {}
    return 'navigate';
  }
  function misma(a) { var r = function (p) { return p.replace(/\/index\.html$/, '/').replace(/\/$/, ''); }; return a.host === w.location.host && r(a.pathname) === r(w.location.pathname); }
  d.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="#"]') : null;
    if (!a || a.target === '_blank' || !misma(a)) return;
    var el = blanco(a.hash);
    if (!el) return;
    ev.preventDefault();
    cierraMenu();
    ve(el);
  });
  w.addEventListener('hashchange', function () { var el = blanco(w.location.hash); if (el) sosten(el); });
  // Al regresar con «atrás» o al recargar, el navegador devuelve a la persona a donde estaba: ahí no se mete.
  if (['back_forward', 'reload'].indexOf(comoEntro()) === -1) { var alEntrar = blanco(w.location.hash); if (alEntrar) sosten(alEntrar); }
  w.TGSitio = { ve: ve };

  /* ─────────────────────────── 2 · EL ALTA ─────────────────────────── */
  var WEBAPP = 'https://script.google.com/macros/s/AKfycby6OJhLRDItCPo6SonyFeX48mA4OqPEd84evMj_ektG7RT67VOL3CmYpr2QrfcKAKFN0w/exec';
  // Cuántos dígitos lleva un celular en cada país del formulario, sin la lada.
  var DIGITOS = { '52': [10], '1': [10], '34': [9], '54': [10, 11], '57': [10], '51': [9], '56': [9], '593': [9], '58': [10], '506': [8],
    '507': [8], '503': [8], '502': [8], '504': [8], '505': [8], '591': [8], '595': [9], '598': [8], '55': [10, 11], '44': [10],
    '49': [10, 11], '33': [9], '39': [9, 10], '351': [9] };
  var A = {
    es: {
      enviando: 'Un momento…', preparando: { adultos: 'Preparando tu libro…', kids: 'Preparando su cuento…' }, falta: { nombre: '¿Cómo te llamas?', correo: 'Falta tu correo' }, correoMal: 'Revisa tu correo', tel: 'Tu número lleva {d} dígitos',
      noSePudo: 'No se pudo. Toca otra vez', noSePudoMas: 'Tus datos siguen aquí. Si vuelve a pasar, escríbenos por WhatsApp: 55 3239 4017.',
      listo: 'Listo{n}', vuelta: '¡Qué gusto verte de vuelta{n}!', yaEsta: 'Ya estás en Triggui{n}', fin: 'Tu prueba ya terminó', finMas: 'Elige tu plan y siguen llegando.',
      adultos: {
        va: 'Tu primer libro va a {c}.', manana: 'Tu primer libro va mañana temprano a {c}.', vaWa: 'Tu primer libro va a {c} y a tu WhatsApp.', vueltaMas: 'El libro de esta semana va a {c}.',
        semana: 'El de esta semana ya te llegó. El próximo va el lunes a {c}.', lunes: 'Te sigue llegando a {c}.',
        cambio: 'Listo{n}: ahora te llegan los libros', cambioMas: 'Desde hoy te llegan los libros para ti en lugar de los cuentos de Kids. El primero va a {c}.'
      },
      kids: {
        va: 'Su primer cuento va a {c}.', manana: 'Su primer cuento va mañana temprano a {c}.', vaWa: 'Su primer cuento va a {c} y a tu WhatsApp.', vueltaMas: 'El cuento de esta semana va a {c}.',
        semana: 'El de esta semana ya les llegó. El próximo va el lunes a {c}.', lunes: 'Les sigue llegando a {c}.',
        cambio: 'Listo{n}: ahora te llega Kids', cambioMas: 'Desde hoy te llegan los cuentos de Kids en lugar de los libros de adultos. El primero va a {c}.'
      },
      soloWa: 'El de esta semana ya va a tu WhatsApp.', busca: 'Si no lo ves en un minuto, búscalo en Promociones o en Spam.'
    },
    en: {
      enviando: 'One moment…', preparando: { adultos: 'Getting your book ready…', kids: 'Getting their story ready…' }, falta: { nombre: 'What is your name?', correo: 'Your email is missing' }, correoMal: 'Check your email', tel: 'Your number needs {d} digits',
      noSePudo: 'It did not go through. Tap again', noSePudoMas: 'Your details are still here. If it happens again, write to us on WhatsApp: +52 55 3239 4017.',
      listo: 'Done{n}', vuelta: 'Welcome back{n}', yaEsta: 'You are already in Triggui{n}', fin: 'Your trial is over', finMas: 'Choose your plan and they keep coming.',
      adultos: {
        va: 'Your first book is on its way to {c}.', manana: 'Your first book goes out early tomorrow to {c}.', vaWa: 'Your first book is on its way to {c} and to your WhatsApp.', vueltaMas: "This week's book is on its way to {c}.",
        semana: 'You already got the one for this week. The next one goes out on Monday to {c}.', lunes: 'It keeps coming to {c}.',
        cambio: 'Done{n}: the books are back', cambioMas: 'From today you get the books for you instead of the Kids stories. The first one is on its way to {c}.'
      },
      kids: {
        va: 'Their first story is on its way to {c}.', manana: 'Their first story goes out early tomorrow to {c}.', vaWa: 'Their first story is on its way to {c} and to your WhatsApp.', vueltaMas: "This week's story is on its way to {c}.",
        semana: 'You already got the one for this week. The next one goes out on Monday to {c}.', lunes: 'It keeps coming to {c}.',
        cambio: 'Done{n}: now you get Kids', cambioMas: 'From today you get the Kids stories instead of the books for adults. The first one is on its way to {c}.'
      },
      soloWa: 'The one for this week is on its way to your WhatsApp.', busca: 'If you do not see it in a minute, look in Promotions or Spam.'
    }
  };

  /** El número sin su lada: «+52 55 1234 5678», «521 55…», «0044 07…» o el que pone solo el teléfono. */
  function nacional(crudo, lada) {
    var n = String(crudo || '').replace(/\D/g, ''), largos = DIGITOS[lada] || [7, 12], max = largos[largos.length - 1];
    if (n.length > max && n.indexOf('00' + lada) === 0) n = n.slice(2 + lada.length);
    else if (n.length > max && n.indexOf(lada) === 0) n = n.slice(lada.length);
    if (lada === '52' && n.length === 13 && /^04[45]/.test(n)) n = n.slice(3);
    if (lada === '52' && n.length === 11 && n.charAt(0) === '1') n = n.slice(1);
    if (lada !== '39') n = n.replace(/^0+/, '');
    return n;
  }
  function cuantos(g) { return g.length === 1 ? String(g[0]) : g[0] + (ingles ? ' or ' : g[1] === 11 ? ' u ' : ' o ') + g[1]; }

  function alta(f) {
    var t = A[ingles ? 'en' : 'es'], perfil = f.getAttribute('data-alta') === 'kids' ? 'kids' : 'adultos', p = t[perfil];
    var e = function (n) { return f.querySelector('[data-c="' + n + '"]'); };
    var btn = f.querySelector('button[type="submit"]'), estado = f.querySelector('.alta-estado'), pais = e('pais'), tel = e('tel');
    var abierta = Date.now(), original = btn.textContent, ocupado = false, regreso = 0;
    var lada = function () { return String(pais.value || '+52').replace(/\D/g, ''); };
    function evento(n, v) { avisa(n, { event_category: 'conversion', event_label: perfil === 'kids' ? 'kids' : (u('utm_source') || 'direct'), value: v || 0, currency: 'MXN' }); }
    function boton(txt, tono) { btn.textContent = txt; btn.setAttribute('data-tono', tono || ''); }
    function di(txt) { estado.textContent = txt || ''; estado.hidden = !txt; }
    function vuelve(ms) { clearTimeout(regreso); regreso = setTimeout(function () { boton(original); btn.disabled = false; ocupado = false; }, ms); }
    function mal(txt, campo) { boton(txt, 'mal'); if (campo) { campo.setAttribute('aria-invalid', 'true'); try { campo.focus(); } catch (x) {} } vuelve(2600); }
    f.addEventListener('input', function (ev) { ev.target.removeAttribute('aria-invalid'); });
    tel.addEventListener('blur', function () { if (tel.value) tel.value = nacional(tel.value, lada()); });
    pais.addEventListener('change', function () { tel.placeholder = lada() === '52' ? '55 1234 5678' : t.tel.replace('{d}', cuantos(DIGITOS[lada()] || [10])); });

    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (ocupado) return;
      var v = function (n) { return (e(n).value || '').replace(/\s+/g, ' ').trim(); };
      var nombre = v('nombre'), correo = v('correo').toLowerCase(), num = nacional(v('tel'), lada()), largos = DIGITOS[lada()] || [10];
      di('');
      if (!nombre) return mal(t.falta.nombre, e('nombre'));
      if (!correo) return mal(t.falta.correo, e('correo'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal(t.correoMal, e('correo'));
      if (num && (num.length < largos[0] || num.length > largos[largos.length - 1])) return mal(t.tel.replace('{d}', cuantos(largos)), tel);
      ocupado = true; btn.disabled = true; boton(t.enviando);
      // Quien pone su número pide que su primer libro le llegue también por WhatsApp: lo dice el renglón de abajo del campo.
      var corte = nombre.indexOf(' '), cuerpo = new URLSearchParams({ first_name: corte > 0 ? nombre.slice(0, corte) : nombre, last_name: corte > 0 ? nombre.slice(corte + 1) : '', email: correo, phone: num ? '+' + lada() + num : '',
        source: perfil === 'kids' ? 'triggui_kids_form' : 'triggui_god_v18k_form', perfil: perfil, lang: ingles ? 'en' : 'es', wa_ok: num ? '1' : '',
        website: e('trampa').value, t0: String(abierta), dt: String(Date.now() - abierta),
        utm_source: u('utm_source') || 'direct', utm_medium: u('utm_medium') || 'none', utm_campaign: u('utm_campaign') || (perfil === 'kids' ? 'none' : 'organic') });
      var r = null, sigue = setTimeout(function () { boton(t.preparando[perfil]); }, 4000);
      // El antibot descarta lo que llega antes de 3 segundos: a una persona rápida (autorrelleno) se le espera, no se le pierde.
      if (Date.now() - abierta < 3300) { await espera(3300 - (Date.now() - abierta)); cuerpo.set('dt', String(Date.now() - abierta)); }
      for (var vez = 1; vez <= 2; vez++) {
        try {
          var resp = await fetch(WEBAPP, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: cuerpo.toString() });
          r = await resp.json();
        } catch (x) { console.warn('Triggui, alta:', x); r = null; }
        if (!r || r.result !== 'lock_timeout' || vez === 2) break;
        await espera(2500);   // otra alta iba en ese momento: se intenta una vez más sola
      }
      clearTimeout(sigue);
      var q = r && r.result, sufijo = perfil === 'kids' ? '_kids' : '';
      var con = function (s) { return s.replace('{n}', r.first_name ? ', ' + r.first_name : '').replace('{c}', correo); };
      if (q === 'invalid_email') { ocupado = false; return mal(t.correoMal, e('correo')); }
      var tarde = r && r.correo === false;   // el correo de hoy no salió (la cuota de Google): va con el envío de la mañana
      if (q === 'new') { evento('lead_captured' + sufijo, 100); boton(con(t.listo), 'bien'); di(tarde ? con(p.manana) + (r.wa ? ' ' + t.soloWa : '') : con(r.wa ? p.vaWa : p.va) + ' ' + t.busca); }
      else if (q === 'cambio') { evento('lead_cambio' + sufijo, 0); boton(con(p.cambio), 'bien'); di(con(p.cambioMas) + (tarde ? '' : ' ' + t.busca)); }
      else if (q === 'reactivated') { evento('lead_reactivated' + sufijo, 50); boton(con(t.vuelta), 'bien'); di(tarde ? con(p.manana) : con(p.vueltaMas) + ' ' + t.busca); }
      else if (q === 'reactivated_capped') { evento('lead_reactivated' + sufijo, 50); boton(con(t.vuelta), 'bien'); di(con(p.semana)); }
      else if (q === 'already_active') { evento('lead_duplicate' + sufijo, 0); boton(con(t.yaEsta), 'bien'); di((r.wa ? t.soloWa + ' ' : '') + con(p.lunes)); }
      else if (q === 'trial_ended') {
        evento('lead_trial_ended' + sufijo, 0); boton(t.fin); di(t.finMas); vuelve(4200);
        var planes = d.getElementById('planes'); if (planes) setTimeout(function () { ve(planes); }, 1400);
        return;
      }
      else { boton(t.noSePudo, 'mal'); di(t.noSePudoMas); vuelve(3200); return; }   // ocupado, error o sin red: sus datos se quedan
      ['nombre', 'correo', 'tel'].forEach(function (n) { e(n).value = ''; });
      vuelve(5200);
    });
  }
  Array.prototype.forEach.call(d.querySelectorAll('form[data-alta]'), alta);

  /* ─────────────────────────── 3 · EL CHAT ─────────────────────────── */
  var chat = d.getElementById('chat'), libro = datos && datos.libro, lang = datos ? datos.lang : 'es', T = datos && datos.T, vistas = [], hablando = false, tocado = false;
  function barra(escribe) { var s = d.querySelector('.tel-barra small'); if (!s) return; s.textContent = s.getAttribute(escribe ? 'data-escribe' : 'data-quieto'); s.classList.toggle('vivo', !!escribe); }
  function baja(hasta) { if (hasta == null) hasta = chat.scrollHeight; if (calma) chat.scrollTop = hasta; else chat.scrollTo({ top: hasta, behavior: 'smooth' }); }
  function suma(html, quien) { var x = d.createElement('div'); x.innerHTML = html; var el = x.firstElementChild; if (quien) el.classList.add(quien); el.classList.add('llega'); chat.appendChild(el); return el; }
  async function escribe(ms) { barra(true); var p = suma('<div class="wm-puntos" aria-hidden="true"><i></i><i></i><i></i></div>'); baja(); await espera(calma ? 60 : ms); p.remove(); barra(false); }
  async function contesta(accion, boton) {
    if (hablando || !libro) return;
    hablando = tocado = true;
    var grupo = boton.closest('.wm-toques'); grupo.classList.remove('invita'); grupo.classList.add('usado'); boton.classList.add('elegido');
    Array.prototype.forEach.call(grupo.querySelectorAll('button'), function (b) { b.disabled = true; });
    vistas.push(accion); avisa('demo_toque', { event_category: 'interaction', event_label: accion, slug: libro.slug });
    suma(P.mia(boton.textContent)); baja(); await espera(calma ? 0 : 420);
    await escribe(900);
    var pieza = suma(P.pieza(libro, lang, accion, T.demo, T)); baja(pieza.offsetTop - chat.offsetTop - 10);
    var mas = P.sigue(libro, lang, accion, vistas, T.demo, datos.toques);
    if (mas) {
      await espera(calma ? 0 : accion === 'tarjeta' ? 2600 : 1500); barra(true); await espera(calma ? 0 : 700); barra(false);
      suma(mas); if (accion !== 'tarjeta') baja(); else hayAbajo();   // la tarjeta se queda a la vista: se está leyendo
    } else { var a = d.getElementById('demo-ayuda'), f = d.getElementById('demo-fin'); if (a && f) { a.textContent = ''; a.appendChild(f.content.cloneNode(true)); } }
    hablando = false;
  }
  /* 🚪 La pregunta de la semana (C1036), en la portada y en Kids, en español y en inglés: tocas uno y te encuentra un libro para cómo vienes. Como en WhatsApp, el libro llega
     cerrado y pregunta dónde abrirlo (C1059); es uno por lunes: si tocas otro color, lo dice y ahí termina. Empieza con la que se publicó; la de esta semana llega de la app. Se mide que tocó, nunca cuál. */
  var laPregunta = datos && datos.pregunta, suyo = null;
  async function contestaPregunta(n, boton) {
    if (hablando || !laPregunta) return;
    hablando = tocado = true; var q = laPregunta, grupo = boton.closest('.wm-toques'), otros = grupo.querySelectorAll('button'), segundo = !!suyo;
    grupo.classList.remove('invita'); boton.classList.add('elegido'); boton.disabled = true;
    if (segundo) { grupo.classList.add('usado'); Array.prototype.forEach.call(otros, function (b) { b.disabled = true; }); }
    else avisa('demo_toque', { event_category: 'interaction', event_label: 'pregunta', puerta: (datos.cat === 'kids' ? 'kids-' : '') + q.k });
    suma(P.mia(boton.textContent)); baja(); await espera(calma ? 0 : 420); await escribe(900);
    if (!segundo) { var l = q.libros[n]; suyo = l[Math.floor(Math.random() * l.length)]; }
    var pieza = suma(segundo ? P.unoPorLunes(suyo, T.demo) : P.cerrado(q, n, suyo, T.demo)); baja(pieza.offsetTop - chat.offsetTop - 10); hayAbajo();
    if (!segundo && !calma) { var g = pieza.querySelector('.wm-toques'); if (g) g.classList.add('invita'); }
    hablando = false;
  }
  async function abreAhi(h, boton) {
    if (hablando || !suyo) return;
    hablando = true; boton.closest('.wm-toques').classList.remove('invita'); boton.classList.add('elegido'); boton.disabled = true; avisa('demo_toque', { event_category: 'interaction', event_label: 'lugar' });
    suma(P.mia(boton.textContent)); baja(); await espera(calma ? 0 : 420); await escribe(900);
    var pieza = suma(P.suHoja(suyo, h, T.demo)); baja(pieza.offsetTop - chat.offsetTop - 10); hayAbajo();
    var a = d.getElementById('demo-ayuda'), f = d.getElementById('demo-fin'); if (a && f) { a.textContent = ''; a.appendChild(f.content.cloneNode(true)); }
    hablando = false;
  }
  function ponPregunta(S) {
    if (tocado || !S || !S.calendario || !S.calendario.length || !S.puertas || !S.libros || ![1, 2, 3].every(function (n) { return S.libros[n] && S.libros[n].length; })) return;
    var q = P.deLaSemana(S, new Date()); if (!q.q || q.t.length !== 3) return;
    q.libros = S.libros; laPregunta = q; if (chat.querySelector('[data-pregunta="' + q.k + '"]')) return;
    var g = chat.querySelector('[data-pregunta]'), x = d.createElement('div'); x.innerHTML = P.pregunta(q, T.demo); if (g) g.replaceWith(x.firstElementChild);
  }
  // Como en WhatsApp: si hay un mensaje más abajo, sale la flecha con su número.
  var flecha = d.querySelector('.tel-abajo');
  function hayAbajo() { if (flecha) flecha.classList.toggle('sale', chat.scrollHeight - chat.scrollTop - chat.clientHeight > 60); }
  if (chat) {
    if (flecha) { flecha.addEventListener('click', function () { baja(); }); chat.addEventListener('scroll', function () { if (flecha.classList.contains('sale')) hayAbajo(); }, { passive: true }); }
    chat.addEventListener('click', function (ev) {
      var mas = ev.target.closest('.wm-mas'); if (mas) { mas.hidden = true; mas.nextElementSibling.hidden = false; return; }
      var b = ev.target.closest('button[data-accion]'); if (!b || b.disabled) return; var a = b.getAttribute('data-accion'); if (/^p[123]$/.test(a)) contestaPregunta(Number(a.charAt(1)), b); else if (/^h[1-4]$/.test(a)) abreAhi(Number(a.charAt(1)), b); else contesta(a, b);
    });
  }
  /* El mensaje llega: primero «escribiendo…», y luego el libro. Con los de esta semana si alcanzaron a llegar. */
  async function abreChat() {
    if (!chat) return;
    var primero = chat.querySelector('.wm-grupo');
    if (calma) { chat.classList.add('listo'); return; }
    barra(true); var p = d.createElement('div'); p.className = 'wm-puntos'; p.innerHTML = '<i></i><i></i><i></i>'; chat.insertBefore(p, primero);
    await Promise.race([Promise.all([laPregunta ? semana : frescos, espera(850)]), espera(1700)]);
    p.remove(); barra(false); primero = chat.querySelector('.wm-grupo'); if (primero) primero.classList.add('llega'); chat.classList.add('listo');
    var g = chat.querySelector('.wm-toques'); if (g) g.classList.add('invita');
  }

  /* ─────────────────────────── 4 · LOS LIBROS ─────────────────────────── */
  var riel = d.getElementById('riel'), caracol = d.getElementById('caracol');
  // Los libros de esta semana. Si no llegan, se queda lo que se publicó: nunca un hueco.
  var frescos = !datos ? Promise.resolve() : fetch('https://app.triggui.com/vitrina.json', { signal: w.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }).then(function (r) { return r.ok ? r.json() : null; }).then(function (V) {
    var c = V && V[datos.cat]; if (!c || !c.libros || c.libros.length < 4 || !(V.generado >= datos.generado)) return;
    if (V.generado === datos.generado && c.libros[0].slug === libro.slug) return;
    if (!tocado && chat && !laPregunta) { libro = c.libros[0]; chat.innerHTML = P.mensaje(libro, lang, T.demo); }
    if (datos.cat !== 'kids') { d.body.style.setProperty('--acento', c.libros[0].acento); c.libros[0].luces.forEach(function (x, i) { d.body.style.setProperty('--l' + (i + 1), x); }); }
    if (riel) riel.innerHTML = P.riel(c.libros, lang, T);
    if (caracol) caracol.innerHTML = P.espiral(c.espiral, lang);
  }).catch(function () { /* la app no contestó: la página queda como se publicó */ }).then(function () { librosListos = true; });
  var semana = !laPregunta || !chat ? Promise.resolve() : fetch('https://app.triggui.com/puertas-sitio' + (datos.cat === 'kids' ? '-kids' : '') + (lang === 'en' ? '-en' : '') + '.json', { signal: w.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }).then(function (r) { return r.ok ? r.json() : null; }).then(ponPregunta).catch(function () { /* queda la que se publicó */ });
  abreChat();

  // Las flechas del riel (en la computadora)
  Array.prototype.forEach.call(d.querySelectorAll('[data-mueve]'), function (b) {
    b.addEventListener('click', function () { var t = riel.querySelector('.tj'); riel.scrollBy({ left: Number(b.getAttribute('data-mueve')) * (t ? t.offsetWidth + 20 : 340), behavior: calma ? 'auto' : 'smooth' }); });
  });

  // Una melodía a la vez: la del riel o la del chat. Al terminar sus treinta segundos se apaga sola.
  var voz = null, suena = null;
  function pinta(b, si) {
    if (!b) return;
    b.classList.toggle('suena', si); if (!si) b.style.removeProperty('--va');
    if (b.classList.contains('wm-oye')) b.textContent = b.getAttribute(si ? 'data-si' : 'data-no'); else b.setAttribute('aria-pressed', String(si));
  }
  function calla() { if (voz) voz.pause(); pinta(suena, false); suena = null; }
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-audio]') : null; if (!b) return;
    if (suena === b) { calla(); return; }
    calla(); if (!voz) { voz = new Audio(); voz.addEventListener('timeupdate', function () { if (suena && voz.duration) suena.style.setProperty('--va', (voz.currentTime / voz.duration * 100).toFixed(1) + '%'); }); voz.addEventListener('ended', calla); voz.addEventListener('error', calla); }
    suena = b; pinta(b, true); voz.src = b.getAttribute('data-audio');
    voz.play().then(function () { avisa('musica_play', { contexto: b.classList.contains('wm-oye') ? 'sitio_chat' : 'sitio_riel', slug: b.getAttribute('data-slug') }); }).catch(function () { if (suena === b) calla(); });
  });

  // La Espiral se va llenando la primera vez que se ve
  if (caracol) {
    if (!w.IntersectionObserver || calma) caracol.classList.add('vista', 'quieta');
    else { var ojoE = new IntersectionObserver(function (v) { if (v.some(function (x) { return x.isIntersecting; })) { ojoE.disconnect(); caracol.classList.add('vista'); setTimeout(function () { caracol.classList.add('quieta'); }, 1900); } }, { threshold: 0.25 }); ojoE.observe(caracol); }
  }

  /* ─────────────────────────── 5 · LO DEMÁS ─────────────────────────── */
  var menu = d.querySelector('.cab-menu'), panel = d.getElementById('panel'), cab = d.getElementById('cab');
  function abreMenu(si) { if (!menu || !panel) return; menu.setAttribute('aria-expanded', String(si)); menu.setAttribute('aria-label', menu.getAttribute(si ? 'data-cierra' : 'data-abre')); panel.classList.toggle('abierto', si); raiz.style.overflow = si ? 'hidden' : ''; }
  function cierraMenu() { if (panel && panel.classList.contains('abierto')) abreMenu(false); }
  if (menu) { menu.addEventListener('click', function () { abreMenu(menu.getAttribute('aria-expanded') !== 'true'); }); d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && panel.classList.contains('abierto')) { abreMenu(false); menu.focus(); } }); panel.addEventListener('click', function (ev) { if (ev.target.closest('a')) abreMenu(false); }); w.addEventListener('resize', function () { if (w.innerWidth > 1080) cierraMenu(); }); }

  // Los flotantes salen cuando ya no se ve el botón de arriba, y se quitan donde estorban: el alta, los planes, el final y el pie.
  var flota = d.getElementById('flota');
  if (flota && w.IntersectionObserver) {
    var aLaVista = [], ojo = new IntersectionObserver(function (vs) {
      vs.forEach(function (x) { var i = aLaVista.indexOf(x.target); if (x.isIntersecting && i < 0) aLaVista.push(x.target); else if (!x.isIntersecting && i >= 0) aLaVista.splice(i, 1); });
      flota.classList.toggle('sale', aLaVista.length === 0 && w.pageYOffset > 240);
    }, { rootMargin: '-6% 0px -6% 0px' });
    ['.heroe .hacer', '.demo', '#form', '#planes', '.fin', '.pie'].forEach(function (s) { var x = d.querySelector(s); if (x) ojo.observe(x); });
  }
  if (cab) { var linea = function () { cab.classList.toggle('baja', w.pageYOffset > 12); }; w.addEventListener('scroll', linea, { passive: true }); linea(); }

  // Lo que se le cuenta a Analytics: qué se tocó y, al elegir plan, el paso a pagar (begin_checkout, con las mismas palabras de Stripe).
  d.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[data-plan],[data-e]') : null; if (!a) return;
    var plan = a.getAttribute('data-plan');
    if (!plan) { avisa('engagement', { event_category: 'interaction', event_label: a.getAttribute('data-e') }); return; }
    var valor = Number(a.getAttribute('data-valor')) || 0, kids = /_kids$/.test(plan);
    avisa(plan, { event_category: 'conversion', event_label: kids ? 'kids' : (u('utm_source') || 'direct'), value: valor, currency: 'MXN' });
    avisa('begin_checkout', { currency: 'MXN', value: valor, items: [{ item_id: plan, item_name: a.getAttribute('data-nombre'), item_category: kids ? 'kids' : 'adultos', price: valor, quantity: 1 }] });
  });

  // La página de pago con la marca de Triggui (/api/pagar), del color de esta semana. El botón sigue siendo la liga de pago: si la
  // función falla, tarda más de 3 segundos o la persona abre en otra pestaña, se va por ahí. Nadie se queda sin pagar.
  d.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[data-pagar]') : null;
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || !w.fetch || !w.AbortController) return;
    ev.preventDefault();
    if (a.getAttribute('aria-busy') === 'true') return;
    var liga = a.href, de = '', color = '', corta = new AbortController(), reloj = w.setTimeout(function () { corta.abort(); }, 3000), ido = false;
    function ve(url) { if (ido) return; ido = true; w.clearTimeout(reloj); w.location.href = url; }
    try { de = new URL(liga).searchParams.get('client_reference_id') || ''; color = w.getComputedStyle(a).getPropertyValue('--acento').trim(); } catch (e) { /* sale con el color de la casa */ }
    a.setAttribute('aria-busy', 'true');
    w.fetch('/api/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan: a.getAttribute('data-pagar'), de: de, color: color }), signal: corta.signal })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { ve(/^https:\/\/checkout\.stripe\.com\//.test(String(j.url || '')) ? j.url : liga); })
      .catch(function () { ve(liga); });
  });
  w.addEventListener('pageshow', function () { d.querySelectorAll('a[data-pagar][aria-busy]').forEach(function (a) { a.removeAttribute('aria-busy'); }); });
})();
