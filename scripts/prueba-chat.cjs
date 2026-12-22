// 📱 prueba-chat.cjs · La portada y Kids en un navegador de verdad: el mensaje de esta semana llega y contesta hasta el final; los libros
// se refrescan solos y, si la app no contesta, nunca queda un hueco; nada se sale de la pantalla en ningún ancho; una melodía a la vez.
// Uso: node scripts/prueba-chat.cjs [motor]      (con Playwright a la mano: NODE_PATH=/opt/npm-tools/node_modules)
"use strict";
const pw = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const RAIZ = path.join(__dirname, ".."), TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg" };
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const SILENCIO = (function () { const n = 8000, w = Buffer.alloc(44 + n, 128); w.write("RIFF", 0); w.writeUInt32LE(36 + n, 4); w.write("WAVEfmt ", 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(8000, 24); w.writeUInt32LE(8000, 28); w.writeUInt16LE(1, 32); w.writeUInt16LE(8, 34); w.write("data", 36); w.writeUInt32LE(n, 40); return w; })();
const srv = http.createServer(function (q, r) { let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; const f = path.join(RAIZ, u); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, "127.0.0.1", ok); }); const base = "http://127.0.0.1:" + srv.address().port, b = await pw[process.argv[2] || "chromium"].launch(); let bien = 0; const ok = function (t) { bien++; console.log("  ✔ " + t); };
  const LIBROS = JSON.parse(fs.readFileSync(path.join(RAIZ, "libros.json"), "utf8"));
  async function abre(ruta, ancho, vitrina, mas) {
    const c = await b.newContext(Object.assign({ viewport: { width: ancho, height: 844 }, locale: "es-MX" }, mas || {})), errores = [];
    await c.route("**/*", function (r) { const u = r.request().url(); if (u.startsWith(base)) return r.continue();
      if (/app\.triggui\.com\/vitrina\.json/.test(u)) return vitrina ? r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(vitrina) }) : r.abort();
      if (r.request().resourceType() === "media") return r.fulfill({ status: 200, contentType: "audio/wav", body: SILENCIO });
      return r.request().resourceType() === "image" ? r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }) : r.abort(); });
    const p = await c.newPage(); p.on("pageerror", function (e) { errores.push(String(e)); }); await p.goto(base + ruta, { waitUntil: "load" }); return { c: c, p: p, errores: errores };
  }
  const listo = function (p) { return p.waitForSelector("#chat.listo", { timeout: 6000 }); };

  for (const [ruta, pasos, cta] of [["/", 4, "Quiero el mío"], ["/en/", 4, "I want mine"], ["/kids/", 3, "Queremos el nuestro"], ["/en/kids/", 3, "We want ours"]]) {
    const E = await abre(ruta, 390, null); await listo(E.p); let n = 0;
    for (; n < 6; n++) { const x = E.p.locator("#chat .wm-toques:not(.usado) button[data-accion]").first(); if (!await x.count()) break; const antes = await E.p.locator("#chat > *").count(), dice = (await x.textContent()).trim(); await x.click();
      await E.p.waitForFunction(function (k) { return document.querySelectorAll("#chat > *").length >= k; }, antes + 2, { timeout: 9000 }); assert.strictEqual((await E.p.locator("#chat .wm-yo").last().textContent()).replace(/9:42.*/, "").trim(), dice, ruta + ": lo que se toca queda escrito");
      await E.p.waitForFunction(function (t) { return document.querySelector("#chat .wm-toques:not(.usado) button[data-accion]") || document.getElementById("demo-ayuda").textContent.includes(t); }, cta, { timeout: 12000 }); }
    assert.strictEqual(n, pasos, ruta + ": toques hasta el final"); assert.ok((await E.p.textContent("#demo-ayuda")).includes(cta), ruta + ": al terminar, invita"); assert.deepStrictEqual(E.errores, [], ruta); await E.c.close(); ok(ruta + ": llega el mensaje y contesta los " + pasos + " toques, hasta la invitación");
  }

  { const V = JSON.parse(JSON.stringify(LIBROS)); V.generado = "2099-01-01"; for (const c of ["adultos", "kids"]) V[c].libros.shift();
    for (const [ruta, cat] of [["/", "adultos"], ["/en/kids/", "kids"]]) { const E = await abre(ruta, 390, V); await listo(E.p); const lang = ruta.startsWith("/en/") ? "en" : "es", l = V[cat].libros[0];
      assert.ok((await E.p.textContent("#chat")).includes(l[lang].titulo), ruta + ": el mensaje es el del libro nuevo"); assert.strictEqual(await E.p.locator("#riel .tj").count(), V[cat].libros.length);
      if (cat === "adultos") assert.strictEqual((await E.p.evaluate(function () { return document.body.style.getPropertyValue("--acento"); })).trim(), l.acento, "el sitio se viste del libro nuevo"); assert.deepStrictEqual(E.errores, []); await E.c.close(); }
    for (const mala of [null, {}, { generado: "2099-01-01", adultos: { libros: [] } }, { generado: "2001-01-01", adultos: V.adultos, kids: V.kids }]) { const E = await abre("/", 390, mala); await listo(E.p); assert.ok((await E.p.textContent("#chat")).includes(LIBROS.adultos.libros[0].es.titulo)); assert.strictEqual(await E.p.locator("#riel .tj").count(), LIBROS.adultos.libros.length); assert.deepStrictEqual(E.errores, []); await E.c.close(); }
    ok("los libros de la semana entran solos; si no llegan, llegan vacíos o son más viejos, queda lo que se publicó"); }

  for (const ruta of ["/", "/en/", "/kids/", "/en/kids/", "/privacy.html", "/en/privacy.html"]) for (const w of [320, 360, 390, 430, 600, 768, 820, 1024, 1081, 1280, 1440, 1920, 2560]) {
    const E = await abre(ruta, w, null); await E.p.waitForTimeout(120); const m = await E.p.evaluate(function () { const W = document.documentElement.clientWidth; return { ancho: document.documentElement.scrollWidth, W: W, sale: [...document.querySelectorAll("h1,h2,h3,p,.bt,label,summary,.plan,.tel,.idioma")].filter(function (e) { if (e.closest(".riel,.panel,.flota,.oculto,.solo-lector")) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(function (e) { return e.tagName + "." + e.className; }).slice(0, 4) }; });
    assert.ok(m.ancho <= m.W && !m.sale.length, ruta + " a " + w + ": se sale " + JSON.stringify(m)); await E.c.close(); }
  ok("seis páginas en trece anchos, de 320 a 2560: nada se sale de la pantalla");

  { const E = await abre("/", 390, null); await listo(E.p); await E.p.evaluate(function () { window.__suenan = 0; HTMLMediaElement.prototype.play = function () { window.__suenan++; return Promise.resolve(); }; HTMLMediaElement.prototype.pause = function () { window.__suenan--; }; });
    const s = E.p.locator("#riel .tj-son"); await s.nth(0).click(); assert.strictEqual(await s.nth(0).getAttribute("aria-pressed"), "true"); await s.nth(1).evaluate(function (x) { x.click(); }); assert.deepStrictEqual([await s.nth(0).getAttribute("aria-pressed"), await s.nth(1).getAttribute("aria-pressed")], ["false", "true"]); await s.nth(1).evaluate(function (x) { x.click(); }); assert.strictEqual(await s.nth(1).getAttribute("aria-pressed"), "false");
    await E.p.evaluate(function () { window.scrollTo({ top: 0, behavior: "instant" }); }); await E.p.waitForTimeout(500);
    assert.strictEqual(await E.p.evaluate(function () { return document.getElementById("flota").classList.contains("sale"); }), false, "arriba no hay flotantes"); await E.p.evaluate(function () { document.getElementById("espiral").scrollIntoView({ behavior: "instant" }); }); await E.p.waitForTimeout(700); assert.strictEqual(await E.p.evaluate(function () { return document.getElementById("flota").classList.contains("sale"); }), true, "salen a media página");
    await E.p.evaluate(function () { document.getElementById("planes").scrollIntoView({ behavior: "instant" }); }); await E.p.waitForTimeout(700); assert.strictEqual(await E.p.evaluate(function () { return document.getElementById("flota").classList.contains("sale"); }), false, "sobre los planes, no estorban"); assert.deepStrictEqual(E.errores, []); await E.c.close(); ok("una melodía a la vez, y los flotantes salen solo donde sirven"); }

  { const E = await abre("/", 390, null, { javaScriptEnabled: false }); assert.ok(await E.p.isVisible("#chat .wm-el") && await E.p.isVisible(".caracol a") && await E.p.isVisible("#planes")); await E.c.close(); const Q = await abre("/", 390, null, { reducedMotion: "reduce" }); await listo(Q.p); assert.ok(await Q.p.isVisible("#chat .wm-el")); await Q.c.close(); ok("sin JavaScript se lee completa, y a quien pide menos movimiento no se le mueve nada"); }

  { const E = await abre("/", 390, null); await listo(E.p); const pasan = await E.p.evaluate(function () { window.__ev = []; window.gtag = function (a, b, c) { window.__ev.push([b, c]); }; document.querySelector('[data-plan="mensual"]').addEventListener("click", function (e) { e.preventDefault(); }); document.querySelector('[data-plan="mensual"]').click(); return window.__ev; });
    assert.deepStrictEqual(pasan.map(function (x) { return x[0]; }), ["mensual", "begin_checkout"]); assert.deepStrictEqual(pasan[1][1].items[0], { item_id: "mensual", item_name: "Triggui Completo", item_category: "adultos", price: 149, quantity: 1 }); await E.c.close(); ok("al elegir plan, Analytics se entera con el nombre y el precio de Stripe"); }
  await b.close(); srv.close(); console.log("Todo en verde: " + bien + " grupos.");
})().catch(function (e) { console.log("  ✘ " + (e && e.stack || e)); process.exit(1); });
