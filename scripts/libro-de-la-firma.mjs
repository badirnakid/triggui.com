// 📕 Dibuja firma/libro.png, el libro cerrado de la firma de correo (C1123): el mismo dibujo de la app (api/_dibujo.js), solo y sin fondo, al triple de lo que se ve. node scripts/libro-de-la-firma.mjs
import { writeFileSync, mkdirSync } from 'node:fs'; import { createCanvas, Path2D } from '@napi-rs/canvas';
if (!globalThis.Path2D) globalThis.Path2D = Path2D;
const { default: L } = await import('../api/_dibujo.js');
export const VISTO = [46, 72];   // lo que mide en el correo
const E = 3, [W, H] = VISTO.map((x) => x * E), F = (1 + Math.sqrt(5)) / 2, h = 61 * E, c = createCanvas(W, H), g = c.getContext('2d');
L.pinta(g, { c: ['#7E95F1', '#3086E8', '#1E13AE', '#0B4A65'] }, { W, cx: W / 2, y0: 3 * E, h, w0: h / F, w1: h * .98, chispa: 0 }, { o: 0, u: .5, v: .5 });
mkdirSync(new URL('../firma/', import.meta.url), { recursive: true }); writeFileSync(new URL('../firma/libro.png', import.meta.url), await c.encode('png')); console.log('firma/libro.png', W + ' × ' + H);
