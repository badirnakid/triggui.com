#!/usr/bin/env node
/* 🖼️ La imagen que se ve al compartir triggui.com y triggui.com/kids (og/*.jpg): la misma letra y la misma noche que la imagen que
 * llega por WhatsApp, con tres portadas de las que ya llegaron. Se corre a mano cuando cambian las palabras: necesita Playwright.
 * Uso: node scripts/imagen-del-sitio.mjs [--portadas ../triggui-app/public]     (lee libros.json) */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { TEXTOS } from '../fuente/textos.mjs';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), i = process.argv.indexOf('--portadas'), carpeta = i > 0 ? process.argv[i + 1] : '';
const V = JSON.parse(readFileSync(join(R, 'libros.json'), 'utf8')), logo = 'data:image/webp;base64,' + readFileSync(join(R, 'trigguiletrasblanco.webp')).toString('base64');
const foto = (u) => { const f = carpeta && join(carpeta, new URL(u).pathname); return f && existsSync(f) ? 'data:image/webp;base64,' + readFileSync(f).toString('base64') : u; };
const ELIGE = { adultos: ['los-habitos-secretos-de-los-genios', 'el-hombre-en-busca-de-sentido', 'en-pocas-palabras'], kids: ['james-y-el-melocoton-gigante', 'el-grufalo', 'orejas-de-mariposa'] };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); mkdirSync(join(R, 'og'), { recursive: true });
for (const cat of ['adultos', 'kids']) for (const lang of ['es', 'en']) {
  const T = TEXTOS[cat][lang], L = V[cat].libros, tres = ELIGE[cat].map((s) => L.find((l) => l.slug === s)).filter(Boolean), kids = cat === 'kids';
  while (tres.length < 3) tres.push(L.find((l) => !tres.includes(l)));
  await p.setContent(`<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=${kids ? 'Fredoka:wght@600' : 'Fraunces:opsz,wght@9..144,600'}&family=Plus+Jakarta+Sans:wght@600&display=swap" rel="stylesheet"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#F5F0E8;background:${kids ? 'linear-gradient(160deg,#0B0F1A,#1F2A5C 70%,#2b3a80)' : 'radial-gradient(70% 90% at 92% 20%,rgba(255,107,74,.36),transparent 70%),radial-gradient(60% 80% at 70% 100%,rgba(232,168,56,.26),transparent 70%),#0B0F1A'}}
h1{position:absolute;left:72px;top:${kids ? 196 : 188}px;width:620px;font:600 ${kids ? 88 : 86}px/1.02 ${kids ? 'Fredoka' : 'Fraunces'},Georgia,serif;letter-spacing:${kids ? '-.01em' : '-.028em'};text-wrap:balance}
p{position:absolute;left:74px;bottom:76px;font:600 27px/1.3 'Plus Jakarta Sans',sans-serif;color:rgba(245,240,232,.78)}img.l{position:absolute;left:72px;top:60px;height:36px}
.c{position:absolute;width:236px;height:354px;object-fit:cover;border-radius:8px;box-shadow:0 30px 60px rgba(0,0,0,.55)}.c1{left:718px;top:176px;transform:rotate(-9deg)}.c2{left:930px;top:166px;transform:rotate(9deg)}.c3{left:826px;top:112px;width:262px;height:393px}
i{position:absolute;right:52px;top:44px;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 36% 34%,#fff8dc,#FFE7A3 52%,#f2c86b);box-shadow:0 0 70px 20px rgba(255,231,163,.3)}</style>
<img class="l" src="${logo}">${kids ? '<i></i>' : ''}<h1>${T.lema}</h1><p>${T.bajo_cta.split(',')[0].replace(/\.$/, '')}</p>${[0, 2, 1].map((k, n) => `<img class="c c${n + 1}" src="${foto(tres[k].portada.src)}">`).join('')}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(500); await p.screenshot({ path: join(R, 'og', cat + '-' + lang + '.jpg'), type: 'jpeg', quality: 86 }); console.log('🖼️ og/' + cat + '-' + lang + '.jpg');
}
await b.close();
