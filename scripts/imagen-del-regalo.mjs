#!/usr/bin/env node
/* 🖼️ La imagen que se ve al compartir Trigguift (og/gift-es.jpg y og/gift-en.jpg): la misma noche, el mismo papel picado y la caja
 * abierta de la página. Se corre a mano cuando cambian las palabras: necesita Playwright y Chrome.
 * Uso: node scripts/imagen-del-regalo.mjs */
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { REGALO } from '../fuente/gift.mjs';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright');
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), b64 = (f, t) => `data:${t};base64,` + readFileSync(join(R, f)).toString('base64');
const capa = (n) => b64(`trigguift/img/${n}-1000.webp`, 'image/webp'), picado = readFileSync(join(R, 'fuente/picado.svg'), 'utf8');
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); mkdirSync(join(R, 'og'), { recursive: true });
for (const lang of ['es', 'en']) {
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:S;font-weight:800;src:url(${b64('letra/sansita.woff2', 'font/woff2')})}@font-face{font-family:J;font-weight:400 700;src:url(${b64('letra/jakarta.woff2', 'font/woff2')})}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#FFF1DC;background:radial-gradient(560px 460px at 74% 58%,rgba(255,79,147,.42),transparent 72%),linear-gradient(180deg,#2A0714 0,#6B1030 46%,#8C1539 100%)}
.p{position:absolute;left:0;right:0;top:-34px;height:200px}.p svg{width:100%;height:100%;overflow:visible}.g-atras{opacity:.42}
img.l{position:absolute;left:72px;top:176px;height:40px}h1{position:absolute;left:70px;top:252px;width:600px;font:800 98px/.95 S,serif;letter-spacing:-.012em;text-wrap:balance}
.c{position:absolute;left:600px;top:-8px;width:600px;height:696px}.c img{position:absolute;inset:0;width:100%;height:100%}.c .t{transform-origin:50% 40%;transform:translate(19%,-30%) rotate(17deg) scale(.8)}</style>
<div class="p">${picado}</div><img class="l" src="${b64('trigguiletrasblanco.webp', 'image/webp')}"><h1>${REGALO[lang].h1}</h1>
<div class="c"><img src="${capa('caja-sombra')}"><img src="${capa('caja-dentro')}"><img class="t" src="${capa('caja-tapa')}"><img src="${capa('idea-suena')}"><img src="${capa('caja-frente')}"></div>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: join(R, 'og', `gift-${lang}.jpg`), type: 'jpeg', quality: 88 }); console.log(`🖼️ og/gift-${lang}.jpg`);
}
await b.close();
