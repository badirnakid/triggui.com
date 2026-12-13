// La página de Triggui Kids (C835, 13 de diciembre de 2026): sus dos idiomas, que su formulario da de alta en Kids
// contra el mismo Apps Script que el de la portada, el portón antibot, sus tarjetas y que la portada lleve a ella.
// Uso: node scripts/prueba-kids.mjs
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';

const leer = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const portada = { es: leer('index.html'), en: leer('en/index.html') };
const kids = { es: leer('kids/index.html'), en: leer('en/kids/index.html') };
const webapp = portada.es.match(/const url="(https:\/\/script\.google\.com\/macros\/s\/[^"]+\/exec)"/)[1];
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

  // El formulario: mismo Apps Script que la portada, perfil Kids, su idioma, el portón antibot.
  const textos = JSON.parse(t.match(/var T = (\{.*?\});/)[1]);
  assert.strictEqual(textos.webapp, webapp, lang + ': el formulario no va al mismo Apps Script que la portada');
  assert.strictEqual(textos.lang, lang, lang + ': idioma del alta');
  assert.ok(/perfil:'kids'/.test(t) && /source:'triggui_kids_form'/.test(t) && /lang:T\.lang/.test(t), lang + ': el alta no pide Kids');
  assert.ok(/id="k-hp" name="website"/.test(t) && /t0:String\(window\.__t0/.test(t), lang + ': falta el portón antibot');
  assert.ok(t.includes("dt:String(window.__t0?Date.now()-window.__t0:'')"), lang + ': falta el tiempo medido con el reloj del teléfono (C844)');
  for (const id of ['k-nombre', 'k-apellido', 'k-correo', 'k-pais', 'k-tel', 'k-enviar'])
    assert.ok(t.includes(`id="${id}"`), lang + ': falta ' + id);
  ok(lang + ': el formulario da de alta en Kids, en ' + lang + ', contra el Apps Script de la portada, con su portón');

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
