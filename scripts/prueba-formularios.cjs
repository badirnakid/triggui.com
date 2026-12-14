// C844 · Los cuatro formularios de triggui.com, en Chromium: mandan «t0» y «dt» (el tiempo con la página abierta,
// medido con el reloj del propio teléfono: el antibot del cartero ya no compara dos relojes) y la trampa vacía.
// Y al darse de alta avisan a Google Analytics: «lead_captured» en la portada y «lead_captured_kids» en Kids
// (los eventos clave que cuenta Google Ads, C858, 13 de diciembre de 2026).
// Correr: node scripts/prueba-formularios.cjs
"use strict";
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const RAIZ = process.argv[2] || path.join(__dirname, "..");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const srv = http.createServer(function (req, res) {
  let r = decodeURIComponent(req.url.split("?")[0]); if (r.endsWith("/")) r += "index.html";
  const f = path.join(RAIZ, r);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
(async function () {
  await new Promise(function (ok) { srv.listen(0, "127.0.0.1", ok); });
  const base = "http://127.0.0.1:" + srv.address().port;
  const b = await chromium.launch();
  let bien = 0;
  for (const d of [["/", "home"], ["/en/", "home"], ["/kids/", "kids"], ["/en/kids/", "kids"]]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX" });
    const cuerpos = [], errores = [];
    await c.route("**/*", function (route) {
      const u = route.request().url();
      if (u.startsWith(base)) return route.continue();
      if (/script\.google\.com\/macros/.test(u) && route.request().method() === "POST") { cuerpos.push(route.request().postData() || ""); return route.fulfill({ status: 200, contentType: "application/json", body: '{"result":"new","first_name":"Ana","ok":true}' }); }
      return route.abort();
    });
    const p = await c.newPage(); p.on("pageerror", function (e) { errores.push(String(e)); });
    await p.goto(base + d[0], { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1500);
    const abierta = Date.now();
    if (d[1] === "home") {
      await p.fill("#fname", "Ana"); await p.fill("#lname", "Prueba"); await p.fill("#email", "ana@ejemplo.com"); await p.fill("#phone", "5512345678");
      await p.waitForTimeout(3500);
      await p.evaluate(function () { const f = document.querySelector('form[onsubmit*="handleCapture"]'); f.requestSubmit ? f.requestSubmit() : f.submit(); });
    } else {
      const campos = await p.evaluate(function () { return Array.from(document.querySelectorAll("#k-forma input, #k-forma select")).map(function (e) { return (e.id || e.name) + ":" + e.type; }); });
      for (const campo of campos) {
        const id = campo.split(":")[0], tipo = campo.split(":")[1];
        if (id === "k-hp" || tipo === "hidden" || tipo === "checkbox" || tipo === "select-one") continue;
        const v = /mail/i.test(id) ? "ana@ejemplo.com" : /tel|phone|num/i.test(id) || tipo === "tel" ? "5512345678" : /apell|last/i.test(id) ? "Prueba" : "Ana";
        await p.fill("#" + id, v);
      }
      const casillas = await p.$$("#k-forma input[type=checkbox]");
      for (const k of casillas) { try { await k.check(); } catch (e) {} }
      await p.waitForTimeout(3500);
      await p.evaluate(function () { const f = document.getElementById("k-forma"); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", { cancelable: true })); });
    }
    await p.waitForTimeout(1500);
    const transcurrido = Date.now() - abierta;
    const eventos = await p.evaluate(function () { return (window.dataLayer || []).filter(function (a) { return a && a[0] === "event"; }).map(function (a) { return a[1]; }); });
    const alta = d[1] === "home" ? "lead_captured" : "lead_captured_kids";
    assert.ok(eventos.indexOf(alta) >= 0, d[0] + ": sin el evento de alta «" + alta + "» (hubo: " + eventos.join(", ") + ")");
    assert.strictEqual(cuerpos.length, 1, d[0] + ": se esperaba un envío y hubo " + cuerpos.length);
    const q = new URLSearchParams(cuerpos[0]);
    const dt = Number(q.get("dt")), t0 = Number(q.get("t0"));
    assert.ok(t0 > 0, d[0] + ": sin t0");
    assert.ok(dt >= 3000 && dt <= transcurrido + 3000, d[0] + ": dt fuera de rango: " + dt + " (página abierta unos " + transcurrido + " ms)");
    assert.strictEqual(q.get("website"), "", d[0] + ": la trampa debe ir vacía");
    assert.deepStrictEqual(errores, [], d[0] + ": errores de página");
    console.log("  ✔ " + d[0] + ": t0 y dt=" + dt + " ms, la trampa vacía, el evento «" + alta + "», sin errores");
    bien++;
    await c.close();
  }
  await b.close(); srv.close();
  console.log("Todo en verde: " + bien + " formularios.");
})().catch(function (e) { console.log("  ✘ " + (e && e.message || e)); process.exit(1); });
