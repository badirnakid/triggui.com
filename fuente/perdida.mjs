/* 🧭 La página perdida (22 de diciembre de 2026): una dirección que no existe o que se cortó al copiarla. Antes contestaba «The page
 * could not be found», en inglés y en letra de máquina. Ahora enseña el libro de esta semana y por dónde seguir.
 * Sale dos veces: 404.html de triggui.com y 404.html de la app (triggui-app), con las mismas palabras. La escribe construye.mjs. */
const T = {
  es: { t: 'Esta página no está · Triggui', h: 'Esta página no\u00a0está.\nEl\u00a0libro\u00a0sí.', p: 'Quizá la\u00a0liga cambió o\u00a0se\u00a0cortó al\u00a0copiarla. Mientras, el\u00a0de\u00a0esta\u00a0semana:', de: 'de', a: 'Abrir el libro', k: 'Abrirlo juntos', i: 'Ir a triggui.com', ik: 'Ir a Triggui Kids', port: 'Portada de' },
  en: { t: 'This page isn\'t here · Triggui', h: 'This page isn\'t\u00a0here.\nThe\u00a0book\u00a0is.', p: 'Maybe the\u00a0link changed or\u00a0got\u00a0cut when\u00a0it\u00a0was\u00a0copied. Meanwhile, this\u00a0week\'s\u00a0book:', de: 'by', a: 'Open the book', k: 'Open it together', i: 'Go to triggui.com', ik: 'Go to Triggui Kids', port: 'Cover of' }
};
const corto = (b) => ({ autor: b.autor, src: b.portada.src, w: b.portada.w, h: b.portada.h, luces: b.luces.slice(0, 2), acento: b.acento, es: { titulo: b.es.titulo, url: b.es.url }, en: { titulo: b.en.titulo, url: b.en.url } });
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function perdida(V, base = '') {
  const L = { adultos: corto(V.adultos.libros[0]), kids: corto(V.kids.libros[0]) }, b = L.adultos, t = T.es;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${t.t}</title>
<meta name="robots" content="noindex"/>
<meta name="theme-color" content="#0B0F1A"/>
<link rel="icon" type="image/png" href="${base}/favicon-180.png"/>
<style>
@font-face{font-family:'Fraunces';font-weight:500 600;font-display:swap;src:url(${base}/letra/fraunces.woff2) format('woff2')}
@font-face{font-family:'Plus Jakarta Sans';font-weight:400 700;font-display:swap;src:url(${base}/letra/jakarta.woff2) format('woff2')}
:root{--l1:${b.luces[0]};--l2:${b.luces[1]};--ac:${b.acento}}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:32px 24px;background:#0B0F1A;color:#F5F0E8;font:17px/1.55 'Plus Jakarta Sans',system-ui,sans-serif;text-align:center;-webkit-font-smoothing:antialiased;isolation:isolate;position:relative;overflow-x:hidden}
body::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.5;background:radial-gradient(60% 46% at 78% 8%,var(--l1),transparent 70%),radial-gradient(56% 50% at 12% 74%,var(--l2),transparent 72%)}
main{max-width:460px}
.logo{display:block;width:104px;height:auto;margin:0 auto 40px}
h1{font:600 clamp(34px,9vw,48px)/1.08 'Fraunces',Georgia,serif;letter-spacing:-.02em;text-wrap:balance;white-space:pre-line}
p{margin:16px auto 26px;color:rgba(245,240,232,.76);max-width:34ch;text-wrap:pretty}
.libro{display:inline-block;color:inherit;text-decoration:none}
.libro img{display:block;width:150px;height:auto;margin:0 auto 14px;border-radius:8px;box-shadow:0 22px 50px rgba(0,0,0,.5);transition:transform .3s}
.libro:hover img{transform:translateY(-4px)}
.libro b{display:block;font-weight:700}
.libro span{color:rgba(245,240,232,.66);font-size:15px}
.ligas{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:26px}
.ligas a{min-height:48px;display:inline-flex;align-items:center;padding:0 24px;border-radius:99px;font-weight:700;font-size:16px;text-decoration:none;color:#F5F0E8;border:1px solid rgba(245,240,232,.24)}
.ligas a:first-child{background:var(--ac);border-color:transparent;color:#0B0F1A}
a:focus-visible{outline:3px solid var(--ac);outline-offset:4px;border-radius:10px}
@media (prefers-reduced-motion:reduce){.libro img{transition:none}}
</style>
</head>
<body>
<main>
<a href="https://triggui.com/" aria-label="Triggui"><img class="logo" src="${base}/trigguiletrasblanco.webp" alt="Triggui" width="174" height="48"/></a>
<h1 id="h">${t.h}</h1>
<p id="p">${t.p}</p>
<a class="libro" id="l" href="${b.es.url}"><img id="c" src="${esc(b.src)}" alt="${t.port} ${esc(b.es.titulo)}" width="${b.w}" height="${b.h}"/><b id="n">${esc(b.es.titulo)}</b><span id="d">${t.de} ${esc(b.autor)}</span></a>
<div class="ligas"><a id="a" href="${b.es.url}">${t.a}</a><a id="i" href="https://triggui.com/">${t.i}</a></div>
</main>
<script>
(function () {
  var T = ${JSON.stringify(T)}, L = ${JSON.stringify(L)}, d = document, e = function (x) { return d.getElementById(x); };
  var ruta = location.pathname.toLowerCase(), kids = /(^|\\/)kids(\\/|$)/.test(ruta), en = /(^|\\/)en(\\/|$)/.test(ruta) || (!/(^|\\/)(t|kids)(\\/|$)/.test(ruta) && /^en/i.test(navigator.language || ''));
  function pinta(b) {
    var t = T[en ? 'en' : 'es'], x = b[en ? 'en' : 'es'], casa = 'https://triggui.com/' + (en ? 'en/' : '') + (kids ? 'kids/' : ''), r = d.documentElement;
    r.lang = en ? 'en' : 'es'; d.title = t.t; e('h').textContent = t.h; e('p').textContent = t.p; e('n').textContent = x.titulo; e('d').textContent = t.de + ' ' + b.autor;
    e('c').src = b.src; e('c').alt = t.port + ' ' + x.titulo; e('c').width = b.w; e('c').height = b.h; e('l').href = e('a').href = x.url; e('a').textContent = kids ? t.k : t.a; e('i').href = casa; e('i').textContent = kids ? t.ik : t.i;
    r.style.setProperty('--l1', b.luces[0]); r.style.setProperty('--l2', b.luces[1]); r.style.setProperty('--ac', b.acento);
  }
  pinta(L[kids ? 'kids' : 'adultos']);
  if (window.fetch) fetch('https://app.triggui.com/vitrina.json').then(function (r) { return r.json(); }).then(function (v) { var b = v[kids ? 'kids' : 'adultos'].libros[0]; if (b && b.es && b.en && b.portada && b.luces) { b.src = b.portada.src; b.w = b.portada.w; b.h = b.portada.h; pinta(b); } }).catch(function () {});
})();
</script>
</body>
</html>
`;
}
