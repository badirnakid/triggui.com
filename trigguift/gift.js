/* La caja de Trigguift: se abre sola una vez, cuando ya se ve, y cada toque saca otra idea. Lo demás es de sitio.js. */
(function () {
  'use strict';
  var d = document, c = d.querySelector('.g-caja'); if (!c) return;
  var linea = d.getElementById('g-linea'), foto = c.querySelector('.g-c-idea'), aire = c.querySelector('.g-papelitos'), IDEAS = JSON.parse(d.getElementById('g-ideas').textContent), ruta = '/trigguift/img/idea-';
  var calma = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), orden = ['suena', 'pausa', 'empieza', 'planea', 'cuida', 'tiene'], i = -1, ocupada = false, tocada = false;
  function fuentes(k) { return { src: ruta + k + '-1000.webp', srcset: ruta + k + '-620.webp 620w, ' + ruta + k + '-1000.webp 1000w' }; }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, calma ? 0 : ms); }); }
  function trae(k) { return new Promise(function (ok) { var m = new Image(), f = fuentes(k); m.onload = m.onerror = ok; m.sizes = foto.sizes; m.srcset = f.srcset; m.src = f.src; }); }
  function papelitos() {
    if (calma) return;
    var color = ['#FFB21F', '#FF4F93', '#2BBFAD', '#FFF1DC', '#FF7A2C', '#8FB1FF'], h = '';
    for (var n = 0; n < 18; n++) {
      var a = (-150 + 120 * n / 17 + (Math.random() * 14 - 7)) * Math.PI / 180, r = 150 + Math.random() * 130, l = 7 + Math.random() * 7;
      h += '<i style="--x:' + Math.round(Math.cos(a) * r) + 'px;--y:' + Math.round(Math.sin(a) * r) + 'px;--g:' + Math.round(Math.random() * 540 - 270) + 'deg;--t:' + (0.8 + Math.random() * 0.55).toFixed(2) + 's;--w:' + l.toFixed(0) + 'px;--h:' + (n % 3 ? l * 1.5 : l).toFixed(0) + 'px;--b:' + (n % 3 ? '2px' : '50%') + ';--c:' + color[n % 6] + '"></i>';
    }
    aire.innerHTML = h; setTimeout(function () { aire.innerHTML = ''; }, 1500);
  }
  async function saca() {
    if (ocupada) return;
    ocupada = true;
    var k = orden[i = (i + 1) % orden.length], f = fuentes(k);
    if (c.dataset.estado === 'abierta') { c.dataset.estado = 'cerrando'; await Promise.all([espera(560), trae(k)]); } else await trae(k);
    foto.srcset = f.srcset; foto.src = f.src; try { await foto.decode(); } catch (e) { /* si no carga, la caja se abre igual y el texto dice la idea */ }
    c.dataset.estado = 'abriendo'; linea.textContent = IDEAS[k]; setTimeout(papelitos, calma ? 0 : 330); await espera(940);
    c.dataset.estado = 'abierta'; c.setAttribute('aria-label', c.dataset.otra); c.title = c.dataset.otra; ocupada = false;
    trae(orden[(i + 1) % orden.length]);
  }
  c.addEventListener('click', function () { tocada = true; if (ocupada) return; saca(); try { window.gtag('event', 'engagement', { event_category: 'interaction', event_label: 'gift_caja_' + orden[i] }); } catch (e) { /* sin Analytics, nada se detiene */ } });
  if (calma || !window.IntersectionObserver) { saca(); return; }
  var ojo = new IntersectionObserver(function (v) {
    if (!v.some(function (x) { return x.isIntersecting; })) return;
    ojo.disconnect();
    setTimeout(function () {
      if (tocada || c.dataset.estado !== 'cerrada') return;
      c.dataset.estado = 'llama';
      setTimeout(function () { if (c.dataset.estado === 'llama') c.dataset.estado = 'cerrada'; if (!tocada) saca(); }, 950);
    }, 700);
  }, { threshold: 0.4 });
  ojo.observe(c);
})();
