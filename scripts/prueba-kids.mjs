// La página de Triggui Kids (C835, 13 de diciembre de 2026): sus dos idiomas, que su formulario da de alta en Kids
// contra el mismo Apps Script que el de la portada, el portón antibot, sus tarjetas y que la portada lleve a ella.
// Uso: node scripts/prueba-kids.mjs
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';

const leer = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const portada = { es: leer('index.html'), en: leer('en/index.html') };
const kids = { es: leer('kids/index.html'), en: leer('en/kids/index.html') };
const sitio = leer('sitio.js');
assert.strictEqual((sitio.match(/https:\/\/script\.google\.com\/macros\/s\/[^']+\/exec/g) || []).length, 1, 'el Apps Script vive en un solo lugar');
let n = 0;
const ok = m => { n++; console.log('✔ ' + m); };

for (const lang of ['es', 'en']) {
  const t = kids[lang];
  const ruta = lang === 'es' ? '/kids/' : '/en/kids/';
  assert.ok(t.startsWith('<!DOCTYPE html>') && t.includes(`<html lang="${lang}"`), lang + ': idioma de la página');
  assert.ok(t.includes(`<link rel="canonical" href="https://triggui.com${ruta}"/>`), lang + ': canónica');
  for (const [h, u] of [['es', '/kids/'], ['en', '/en/kids/'], ['x-default', '/kids/']])
    assert.ok(t.includes(`hreflang="${h}" href="https://triggui.com${u}"`), lang + ': hreflang ' + h);
  ok(lang + ': idioma, canónica y gemelas');

  // El formulario: el código es el mismo de la portada (sitio.js), con perfil Kids; los planes, con la marca de Kids.
  assert.ok(/<form id="k-forma" data-alta="kids"/.test(t) && t.includes('<script src="/sitio.js" defer></script>') && t.includes('<link rel="stylesheet" href="/sitio.css"/>'), lang + ': el formulario no usa sitio.js');
  for (const c of ['trampa', 'nombre', 'apellido', 'correo', 'pais', 'tel', 'wa']) assert.ok(t.includes(`data-c="${c}"`), lang + ': falta el campo ' + c);
  assert.ok(!/data-c="wa"[^>]*checked/.test(t), lang + ': la casilla de WhatsApp nace sin marcar');
  assert.ok(/class="alta-estado" role="status"/.test(t), lang + ': falta dónde contestar');
  ok(lang + ': el formulario da de alta en Kids con el mismo código que la portada, y la casilla de WhatsApp nace sin marcar');

  const planes = t.slice(t.indexOf('<div id="planes">'), t.indexOf('class="tg-planes-pie"'));
  assert.deepStrictEqual([...planes.matchAll(/<b>(\$[\d,]+)<\/b>/g)].map(m => m[1]), ['$129', '$149', '$1,490'], lang + ': los tres planes');
  assert.deepStrictEqual([...planes.matchAll(/client_reference_id=([a-z-]+)/g)].map(m => m[1]), Array(3).fill('kids-' + lang), lang + ': la marca de Kids en las tres ligas');
  assert.ok(t.includes('href="#planes"') && t.includes(`href="${lang === 'es' ? '/' : '/en/'}#planes"`), lang + ': la liga a sus planes y a los de adultos');
  assert.ok(/id="tgPanel"/.test(t) && /TM-CHROME v3/.test(t), lang + ': el menú del teléfono no abre');
  ok(lang + ': los tres planes con su liga de pago marcada, y el menú completo');

  // Las tarjetas del riel y la del héroe existen en el sitio.
  const imgs = [...t.matchAll(/src="(\/vit\/kids-[^"]+\.webp)"/g)].map(m => m[1]);
  assert.ok(imgs.length >= 3, lang + ': el riel trae menos de tres tarjetas');
  for (const i of imgs) assert.ok(existsSync(new URL('..' + i, import.meta.url)), lang + ': falta ' + i);
  for (const m of t.matchAll(/href="(https:\/\/app\.triggui\.com\/kids\/t\/[^"]+)"/g))
    assert.ok(lang === 'en' ? /\/en\/$/.test(m[1]) : !/\/en\/$/.test(m[1]), lang + ': tarjeta en otro idioma: ' + m[1]);
  ok(lang + ': ' + imgs.length + ' tarjetas, todas en el sitio y en su idioma');

  // Reglas de la casa en el texto visible: sin rayas largas, sin ciudades.
  const visible = t.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  assert.ok(!visible.includes('—'), lang + ': trae raya larga');
  assert.ok(!/\b(CDMX|Ciudad de México|Monterrey|Guadalajara|Puebla|Querétaro|Mexico City)\b/.test(visible), lang + ': nombra una ciudad');
  ok(lang + ': sin rayas largas ni ciudades');

  // La portada lleva a Kids por el banner, la familia y el menú.
  const p = portada[lang];
  assert.ok(!p.includes('href="https://app.triggui.com/kids"'), lang + ': la portada todavía manda Kids a la app');
  assert.ok((p.match(new RegExp(`href="${ruta.replace(/\//g, '\\/')}"`, 'g')) || []).length >= 4, lang + ': la portada no lleva a ' + ruta);
  ok(lang + ': la portada lleva a ' + ruta);
}
console.log(n + ' pruebas en verde');
