/* ═══ SITIO ═══ Lo que comparten la portada, Kids y /gracias, en español y en inglés. Una sola copia.
     1 · ANCLAS EXACTAS   cualquier liga a una parte de la página (#planes, #form, #empieza, #espiral…) cae justo ahí,
                          aunque la página siga creciendo mientras carga (la vitrina y sus tarjetas llegan después).
     2 · EL ALTA          el formulario de la prueba: valida, manda y contesta la verdad (nunca dice «Listo» si no se pudo).
     3 · LOS FLOTANTES    «Probar gratis» y WhatsApp se quitan de encima de los planes y del formulario.
   Pruebas: scripts/prueba-anclas.mjs y scripts/prueba-formularios.cjs. */
(function () {
  'use strict';
  var d = document, w = window, raiz = d.documentElement;

  /* ─────────────────────────── 1 · ANCLAS EXACTAS ─────────────────────────── */
  var QUIETO = 1500;    // tras este tiempo sin que la página cambie de alto, el ancla se suelta
  var TOPE = 12000;     // y nunca se sostiene más que esto
  var SENALES = ['wheel', 'touchstart', 'pointerdown', 'mousedown', 'keydown'];   // la persona tomó el control
  var activa = null, viaje = null;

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
  function terminoDeCargar() {
    return d.readyState === 'complete' &&
      (!d.getElementById('espPanel') || !!w.__TV_VITRINA || raiz.classList.contains('tg-sin-vitrina'));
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
      s.reloj = setTimeout(function () { if (terminoDeCargar()) { if (activa === s) suelta(); } else acomoda(); }, QUIETO);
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
    if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) { sosten(el); return; }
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
    ve(el);
  });
  w.addEventListener('hashchange', function () { var el = blanco(w.location.hash); if (el) sosten(el); });
  // Al regresar con «atrás» o al recargar, el navegador devuelve a la persona a donde estaba: ahí no se mete.
  if (['back_forward', 'reload'].indexOf(comoEntro()) === -1) { var alEntrar = blanco(w.location.hash); if (alEntrar) sosten(alEntrar); }
  // Si la vitrina no llega, su lugar apartado se cierra: nunca queda un hueco en blanco.
  if (d.getElementById('espPanel')) w.setTimeout(function () { if (!w.__TV_VITRINA) raiz.classList.add('tg-sin-vitrina'); }, 9000);

  w.TGSitio = { ve: ve };

  /* ─────────────────────────── 2 · EL ALTA ─────────────────────────── */
  var WEBAPP = 'https://script.google.com/macros/s/AKfycby6OJhLRDItCPo6SonyFeX48mA4OqPEd84evMj_ektG7RT67VOL3CmYpr2QrfcKAKFN0w/exec';
  // Cuántos dígitos lleva un celular en cada país del formulario, sin la lada.
  var DIGITOS = { '52': [10], '1': [10], '34': [9], '54': [10, 11], '57': [10], '51': [9], '56': [9], '593': [9], '58': [10], '506': [8],
    '507': [8], '503': [8], '502': [8], '504': [8], '505': [8], '591': [8], '595': [9], '598': [8], '55': [10, 11], '44': [10],
    '49': [10, 11], '33': [9], '39': [9, 10], '351': [9] };
  var OK = 'linear-gradient(135deg,#00FF88 0%,#00BD63 100%)', ORO = 'linear-gradient(135deg,#E8A838 0%,#FF6B4A 100%)',
    YA = 'linear-gradient(135deg,#4ECDC4 0%,#2DD4BF 100%)', MAL = '#ef4444';
  var T = {
    es: {
      enviando: 'Un momento…', preparando: { adultos: 'Preparando tu libro…', kids: 'Preparando su cuento…' }, falta: 'Falta un dato', correoMal: 'Revisa tu correo', tel: 'Tu teléfono lleva {d} dígitos', digitos: '{d} dígitos',
      noSePudo: 'No se pudo. Toca otra vez', noSePudoMas: 'Tus datos siguen aquí. Si vuelve a pasar, escríbenos a info@trestme.com.',
      listo: '✨ Listo{n}', vuelta: '🌒 ¡Qué gusto verte de vuelta{n}!', yaEsta: '✓ Ya estás en Triggui{n}', fin: 'Tu prueba ya terminó',
      finMas: 'Elige tu plan y sigue recibiéndolos.',
      adultos: {
        va: 'Tu primer libro va a {c}.', manana: 'Tu primer libro va mañana temprano a {c}.', vaWa: 'Tu primer libro va a {c} y a tu WhatsApp.', vueltaMas: 'El libro de esta semana va a {c}.',
        semana: 'El de esta semana ya te llegó. El próximo va el lunes a {c}.', lunes: 'Te llega cada lunes a {c}.',
        cambio: '✓ Listo{n}: ahora te llegan los libros', cambioMas: 'Desde hoy te llegan los libros para ti en lugar de los cuentos de Kids. El primero va a {c}.'
      },
      kids: {
        va: 'Su primer cuento va a {c}.', manana: 'Su primer cuento va mañana temprano a {c}.', vaWa: 'Su primer cuento va a {c} y a tu WhatsApp.', vueltaMas: 'El cuento de esta semana va a {c}.',
        semana: 'El de esta semana ya les llegó. El próximo va el lunes a {c}.', lunes: 'Les llega cada lunes a {c}.',
        cambio: '✓ Listo{n}: ahora te llega Kids', cambioMas: 'Desde hoy te llegan los cuentos de Kids en lugar de los libros de adultos. El primero va a {c}.'
      },
      soloWa: 'El de esta semana ya va a tu WhatsApp.', busca: 'Si no lo ves en un minuto, búscalo en Promociones o en Spam.'
    },
    en: {
      enviando: 'One moment…', preparando: { adultos: 'Getting your book ready…', kids: 'Getting their story ready…' }, falta: 'Something is missing', correoMal: 'Check your email', tel: 'Your phone needs {d} digits', digitos: '{d} digits',
      noSePudo: 'It did not go through. Tap again', noSePudoMas: 'Your details are still here. If it happens again, write to info@trestme.com.',
      listo: '✨ Done{n}', vuelta: '🌒 Welcome back{n}', yaEsta: '✓ You are already in Triggui{n}', fin: 'Your trial is over',
      finMas: 'Choose your plan and keep receiving them.',
      adultos: {
        va: 'Your first book is on its way to {c}.', manana: 'Your first book goes out early tomorrow to {c}.', vaWa: 'Your first book is on its way to {c} and to your WhatsApp.', vueltaMas: "This week's book is on its way to {c}.",
        semana: 'You already got the one for this week. The next one goes out on Monday to {c}.', lunes: 'It arrives every Monday at {c}.',
        cambio: '✓ Done{n}: the books are back', cambioMas: 'From today you get the books for you instead of the Kids stories. The first one is on its way to {c}.'
      },
      kids: {
        va: 'Their first story is on its way to {c}.', manana: 'Their first story goes out early tomorrow to {c}.', vaWa: 'Their first story is on its way to {c} and to your WhatsApp.', vueltaMas: "This week's story is on its way to {c}.",
        semana: 'You already got the one for this week. The next one goes out on Monday to {c}.', lunes: 'It arrives every Monday at {c}.',
        cambio: '✓ Done{n}: now you get Kids', cambioMas: 'From today you get the Kids stories instead of the books for adults. The first one is on its way to {c}.'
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
  function cuantos(largos) { return largos.length === 1 ? String(largos[0]) : largos[0] + (largos[1] === 11 ? ' u ' : ' o ') + largos[1]; }

  function alta(f) {
    var lang = /^en/i.test(raiz.lang || '') ? 'en' : 'es', t = T[lang], perfil = f.getAttribute('data-alta') === 'kids' ? 'kids' : 'adultos', p = t[perfil];
    var e = function (n) { return f.querySelector('[data-c="' + n + '"]'); };
    var btn = f.querySelector('button[type="submit"]'), estado = f.querySelector('.alta-estado'), pais = e('pais'), tel = e('tel');
    var abierta = Date.now(), original = btn.innerHTML, ocupado = false, regreso = 0;
    var lada = function () { return String(pais.value || '+52').replace(/\D/g, ''); };
    var u = new URLSearchParams(w.location.search);
    function evento(n, v) { try { w.gtag('event', n, { event_category: 'conversion', event_label: perfil === 'kids' ? 'kids' : (u.get('utm_source') || 'direct'), value: v || 0, currency: 'MXN' }); } catch (x) {} }
    function boton(txt, fondo) { btn.textContent = txt; btn.style.background = fondo || ''; }
    function di(txt) { estado.textContent = txt || ''; estado.hidden = !txt; }
    function vuelve(ms) { clearTimeout(regreso); regreso = setTimeout(function () { btn.innerHTML = original; btn.style.background = ''; btn.disabled = false; ocupado = false; }, ms); }
    function mal(txt, campo) { boton('⚠️ ' + txt, MAL); btn.disabled = true; vuelve(2400); if (campo) try { campo.focus(); } catch (x) {} }

    function guia() { var g = DIGITOS[lada()] || [10]; tel.placeholder = lada() === '52' ? '5512345678' : t.digitos.replace('{d}', lang === 'en' ? g.join(' or ') : cuantos(g)); }
    pais.addEventListener('change', guia);
    tel.addEventListener('blur', function () { if (tel.value) tel.value = nacional(tel.value, lada()); });

    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (ocupado) return;
      var v = function (n) { return (e(n).value || '').trim(); };
      var nombre = v('nombre'), apellido = v('apellido'), correo = v('correo').toLowerCase(), num = nacional(v('tel'), lada()), largos = DIGITOS[lada()] || [10];
      var vacio = ['nombre', 'apellido', 'correo', 'tel'].filter(function (n) { return !v(n); })[0];
      di('');
      if (vacio) return mal(t.falta, e(vacio));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal(t.correoMal, e('correo'));
      if (num.length < largos[0] || num.length > largos[largos.length - 1]) return mal(t.tel.replace('{d}', lang === 'en' ? largos.join(' or ') : cuantos(largos)), tel);
      ocupado = true; btn.disabled = true; boton(t.enviando);
      var cuerpo = new URLSearchParams({ first_name: nombre, last_name: apellido, email: correo, phone: '+' + lada() + num,
        source: perfil === 'kids' ? 'triggui_kids_form' : 'triggui_god_v18k_form', perfil: perfil, lang: lang, wa_ok: e('wa').checked ? '1' : '',
        website: e('trampa').value, t0: String(abierta), dt: String(Date.now() - abierta),
        utm_source: u.get('utm_source') || 'direct', utm_medium: u.get('utm_medium') || 'none', utm_campaign: u.get('utm_campaign') || (perfil === 'kids' ? 'none' : 'organic') });
      var r = null, sigue = setTimeout(function () { boton(t.preparando[perfil]); }, 4000);
      var espera = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
      // El antibot descarta lo que llega antes de 3 segundos: a una persona rápida (autorrelleno) se le espera, no se le pierde.
      if (Date.now() - abierta < 3300) { await espera(3300 - (Date.now() - abierta)); cuerpo.set('dt', String(Date.now() - abierta)); }
      for (var vez = 1; vez <= 2; vez++) {
        try {
          var resp = await fetch(WEBAPP, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: cuerpo.toString() });
          r = await resp.json();
        } catch (x) { console.warn('Triggui · alta:', x); r = null; }
        if (!r || r.result !== 'lock_timeout' || vez === 2) break;
        await espera(2500);   // otra alta iba en ese momento: se intenta una vez más sola
      }
      clearTimeout(sigue);
      var q = r && r.result, sufijo = perfil === 'kids' ? '_kids' : '';
      var con = function (s) { return s.replace('{n}', r.first_name ? ', ' + r.first_name : '').replace('{c}', correo); };
      if (q === 'invalid_email') return mal(t.correoMal, e('correo'));
      var tarde = r && r.correo === false;   // el correo de hoy no salió (la cuota de Google): va con el envío de la mañana
      if (q === 'new') { evento('lead_captured' + sufijo, 100); boton(con(t.listo), OK); di(tarde ? con(p.manana) + (r.wa ? ' ' + t.soloWa : '') : con(r.wa ? p.vaWa : p.va) + ' ' + t.busca); }
      else if (q === 'cambio') { evento('lead_cambio' + sufijo, 0); boton(con(p.cambio), OK); di(con(p.cambioMas) + (tarde ? '' : ' ' + t.busca)); }
      else if (q === 'reactivated') { evento('lead_reactivated' + sufijo, 50); boton(con(t.vuelta), ORO); di(tarde ? con(p.manana) : con(p.vueltaMas) + ' ' + t.busca); }
      else if (q === 'reactivated_capped') { evento('lead_reactivated' + sufijo, 50); boton(con(t.vuelta), ORO); di(con(p.semana)); }
      else if (q === 'already_active') { evento('lead_duplicate' + sufijo, 0); boton(con(t.yaEsta), YA); di((r.wa ? t.soloWa + ' ' : '') + con(p.lunes)); }
      else if (q === 'trial_ended') {
        evento('lead_trial_ended' + sufijo, 0); boton(t.fin, ORO); di(t.finMas); vuelve(4200);
        var planes = d.getElementById('planes'); if (planes) setTimeout(function () { ve(planes); }, 1400);
        return;
      }
      else { boton(t.noSePudo, MAL); di(t.noSePudoMas); vuelve(3200); return; }   // ocupado, error o sin red: sus datos se quedan
      ['nombre', 'apellido', 'correo', 'tel'].forEach(function (n) { e(n).value = ''; });
      e('wa').checked = false;
      vuelve(4200);
    });
    guia();
  }
  Array.prototype.forEach.call(d.querySelectorAll('form[data-alta]'), alta);

  // Los planes de Kids avisan a Analytics al tocarlos, como los de la portada (trackConversion).
  d.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[data-plan]') : null;
    if (a) try { w.gtag('event', a.getAttribute('data-plan'), { event_category: 'conversion', event_label: 'kids', value: Number(a.getAttribute('data-valor')) || 0, currency: 'MXN' }); } catch (x) {}
  });

  /* ─────────────────────────── 3 · LOS FLOTANTES ─────────────────────────── */
  if (w.IntersectionObserver) {
    var aLaVista = [], ojo = new IntersectionObserver(function (vistas) {
      vistas.forEach(function (x) { var i = aLaVista.indexOf(x.target); if (x.isIntersecting && i < 0) aLaVista.push(x.target); else if (!x.isIntersecting && i >= 0) aLaVista.splice(i, 1); });
      raiz.classList.toggle('tg-sin-flotantes', aLaVista.length > 0);
    }, { rootMargin: '-10% 0px -10% 0px' });
    ['planes', 'form', 'empieza'].forEach(function (id) { var x = d.getElementById(id); if (x) ojo.observe(x); });
  }
})();
