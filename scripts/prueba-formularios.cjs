// El alta desde las cuatro páginas (portada y Kids, en español y en inglés), en Chromium, con el Apps Script de mentira.
// Pide nombre y correo; el WhatsApp es opcional, y ponerlo es pedir que el primero llegue también por ahí (lo dice su renglón).
// Qué manda (perfil, idioma, «wa_ok», «t0» y «dt», la trampa vacía), qué contesta según lo que de verdad pasó, los
// teléfonos como la gente los escribe o los pega, y que nunca diga «Listo» si no se pudo.
// Correr: node scripts/prueba-formularios.cjs        (con Playwright a la mano: NODE_PATH=/opt/npm-tools/node_modules)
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
const PAGINAS = [["/", "adultos", "es"], ["/en/", "adultos", "en"], ["/kids/", "kids", "es"], ["/en/kids/", "kids", "en"]];
const boton = 'form[data-alta] button[type="submit"]', dato = function (n) { return 'form[data-alta] [data-c="' + n + '"]'; };

(async function () {
  await new Promise(function (ok) { srv.listen(0, "127.0.0.1", ok); });
  const base = "http://127.0.0.1:" + srv.address().port, b = await chromium.launch();
  let bien = 0;
  const ok = function (t) { bien++; console.log("  ✔ " + t); };

  async function abre(ruta, contesta) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX" }), cuerpos = [], errores = [];
    await c.route("**/*", function (route) {
      const u = route.request().url();
      if (u.startsWith(base)) return route.continue();
      if (/script\.google\.com\/macros/.test(u) && route.request().method() === "POST") {
        cuerpos.push(new URLSearchParams(route.request().postData() || ""));
        const r = contesta[Math.min(cuerpos.length, contesta.length) - 1];
        return r === "red" ? route.abort() : r === "html" ? route.fulfill({ status: 200, contentType: "text/html", body: "<html>error</html>" }) : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r) });
      }
      return route.abort();
    });
    const p = await c.newPage(); p.on("pageerror", function (e) { errores.push(String(e)); });
    await p.goto(base + ruta, { waitUntil: "domcontentloaded" }); await p.waitForFunction(function () { return !!window.TGSitio; });
    return { c: c, p: p, cuerpos: cuerpos, errores: errores };
  }
  async function llena(p, d) {
    const v = Object.assign({ nombre: "Ana Prueba López", correo: "ana@ejemplo.com", tel: "" }, d || {});
    for (const n of ["nombre", "correo", "tel"]) await p.fill(dato(n), v[n]);
    if (v.pais) await p.selectOption(dato("pais"), v.pais);
  }
  const envia = function (p) { return p.click(boton); };
  const estado = async function (p) { await p.waitForFunction(function () { const e = document.querySelector(".alta-estado"); return e && !e.hidden; }, null, { timeout: 15000 }); return p.textContent(".alta-estado"); };

  for (const [ruta, perfil, lang] of PAGINAS) {
    const E = await abre(ruta, [{ result: "new", first_name: "Ana", correo: true, wa: true, perfil: perfil }]);
    assert.ok(/WhatsApp/.test(await E.p.textContent('label[for="a-tel"]')) && /Triggui/.test(await E.p.textContent("#a-wa")), ruta + ": el renglón del WhatsApp dice quién escribe y para qué");
    const abierta = Date.now(); await llena(E.p, { tel: "5512345678" }); await envia(E.p);
    const texto = await estado(E.p), transcurrido = Date.now() - abierta;
    const eventos = await E.p.evaluate(function () { return (window.dataLayer || []).filter(function (a) { return a && a[0] === "event"; }).map(function (a) { return a[1]; }); });
    assert.ok(eventos.indexOf(perfil === "kids" ? "lead_captured_kids" : "lead_captured") >= 0, ruta + ": sin su evento de alta (" + eventos.join(", ") + ")");
    assert.strictEqual(E.cuerpos.length, 1, ruta + ": un solo envío");
    const q = E.cuerpos[0], dt = Number(q.get("dt"));
    assert.deepStrictEqual([q.get("perfil"), q.get("lang"), q.get("wa_ok"), q.get("phone"), q.get("website"), q.get("source"), q.get("first_name"), q.get("last_name")],
      [perfil, lang, "1", "+525512345678", "", perfil === "kids" ? "triggui_kids_form" : "triggui_god_v18k_form", "Ana", "Prueba López"], ruta);
    assert.ok(Number(q.get("t0")) > 0 && dt >= 3000 && dt <= transcurrido + 3000, ruta + ": t0 y dt (" + dt + "); a una persona rápida se le espera para que el antibot no la descarte");
    assert.ok(texto.indexOf("ana@ejemplo.com") >= 0 && /WhatsApp/.test(texto), ruta + ": dice a dónde va: " + texto);
    assert.ok(perfil === "kids" ? /cuento|story/.test(texto) : /libro|book/.test(texto), ruta + ": " + texto);
    assert.deepStrictEqual(E.errores, [], ruta + ": errores de página");
    await E.c.close(); ok(ruta + ": da de alta en " + perfil + " (" + lang + ") con su WhatsApp, y dice «" + texto.slice(0, 60) + "…»");
  }

  // A un número de Estados Unidos, Meta no le entrega el mensaje del lunes: se le dice que todo le llega por correo, y no se pide su WhatsApp. Canadá y las islas, que también son +1, como siempre.
  for (const [ruta, perfil, lang] of PAGINAS) {
    const E = await abre(ruta, [{ result: "new", first_name: "Ana", correo: true, wa: false, perfil: perfil }]), nota = function () { return E.p.textContent("#a-wa"); }, siempre = await nota(), ALLA = lang === "en" ? "In the US, everything comes by email." : perfil === "kids" ? "En Estados Unidos, todo les llega por correo." : "En Estados Unidos, todo te llega por correo.";
    await llena(E.p, { tel: "512", pais: "+1" }); assert.strictEqual(await nota(), ALLA, ruta); await E.p.fill(dato("tel"), "4165550101"); assert.strictEqual(await nota(), siempre, ruta + ": Toronto, como siempre");
    await E.p.fill(dato("tel"), "+1 (512) 555-0101"); assert.strictEqual(await nota(), ALLA); await E.p.selectOption(dato("pais"), "+52"); assert.strictEqual(await nota(), siempre, ruta + ": si cambia de país, regresa"); await E.p.selectOption(dato("pais"), "+1"); await E.p.fill(dato("tel"), "512 555 0101");
    await envia(E.p); const texto = await estado(E.p), q = E.cuerpos[0]; assert.deepStrictEqual([q.get("phone"), q.get("wa_ok")], ["+15125550101", ""], ruta); assert.ok(!/WhatsApp/.test(texto), texto); assert.deepStrictEqual(E.errores, []); await E.c.close();
  }
  ok("un número de Estados Unidos: por correo, y lo dice; Canadá, como siempre");

  // Lo que contesta, según lo que pasó. En ningún caso de falla dice «Listo», y los datos se quedan puestos.
  const DICE = [
    ["sin número no promete WhatsApp", { result: "new", first_name: "Ana", correo: true, wa: false }, /^Listo, Ana/, /^Tu primer libro va a ana@ejemplo\.com\. Si no lo ves/, true],
    ["sin cuota de correo, dice que va mañana", { result: "new", first_name: "Ana", correo: false, wa: true }, /^Listo, Ana/, /mañana temprano a ana@ejemplo\.com\. El de esta semana ya va a tu WhatsApp/, true],
    ["ya estaba", { result: "already_active", first_name: "Ana", correo: false, wa: false }, /^Ya estás en Triggui, Ana/, /^Te sigue llegando a ana@ejemplo\.com\.$/, true],
    ["cambia de perfil", { result: "cambio", first_name: "Ana", correo: true, wa: false }, /^Listo, Ana: ahora te llegan los libros/, /en lugar de los cuentos de Kids/, true],
    ["vuelve de una baja", { result: "reactivated", first_name: "Ana", correo: true, wa: false }, /de vuelta, Ana/, /El libro de esta semana va a ana@ejemplo\.com/, true],
    ["vuelve y ya le llegó el de la semana", { result: "reactivated_capped", first_name: "Ana", correo: false, wa: false }, /de vuelta, Ana/, /ya te llegó\. El próximo va el lunes a ana@ejemplo\.com/, true],
    ["error del servidor", { result: "error" }, /No se pudo/, /Tus datos siguen aquí/, false],
    ["respuesta que no es JSON", "html", /No se pudo/, /Tus datos siguen aquí/, false],
    ["sin red", "red", /No se pudo/, /Tus datos siguen aquí/, false]
  ];
  for (const [que, r, enBoton, enEstado, limpia] of DICE) {
    const E = await abre("/", [r]); await llena(E.p); await envia(E.p);
    const texto = await estado(E.p), btn = await E.p.textContent(boton);
    assert.ok(enBoton.test(btn), que + ": botón «" + btn + "»"); assert.ok(enEstado.test(texto), que + ": «" + texto + "»");
    if (!limpia) assert.ok(!/Listo/.test(btn + texto), que + ": dijo «Listo» sin haberlo logrado");
    assert.strictEqual(await E.p.inputValue(dato("correo")), limpia ? "" : "ana@ejemplo.com", que + ": los datos");
    await E.c.close();
  }
  ok("dice la verdad en los " + DICE.length + " casos: nunca «Listo» si no se pudo, y entonces los datos se quedan");

  { const E = await abre("/", [{ result: "lock_timeout" }, { result: "new", first_name: "Ana", correo: true, wa: false }]);
    await llena(E.p); await envia(E.p); await estado(E.p); assert.strictEqual(E.cuerpos.length, 2); assert.ok(/Listo/.test(await E.p.textContent(boton))); await E.c.close(); ok("si otra alta iba en ese momento, lo intenta una vez más sola"); }

  for (const ruta of ["/", "/kids/"]) {
    const E = await abre(ruta, [{ result: "trial_ended", correo: false, wa: false }]); await llena(E.p); await envia(E.p);
    assert.ok(/Elige tu plan/.test(await estado(E.p))); await E.p.waitForTimeout(4200);
    const arriba = await E.p.evaluate(function () { return Math.round(document.getElementById("planes").getBoundingClientRect().top - document.querySelector(".cab").getBoundingClientRect().bottom); });
    assert.ok(arriba >= 8 && arriba <= 48, ruta + ": lo deja en los planes (" + arriba + ")"); await E.c.close();
  }
  ok("si su prueba ya terminó, lo lleva a los planes, y cae exacto");

  // Los teléfonos, como la gente los escribe, los pega o los pone el teléfono solo.
  const TEL = [["+52", "+52 55 1234 5678", "+525512345678"], ["+52", "52 1 55 1234 5678", "+525512345678"], ["+52", "044 55 1234 5678", "+525512345678"], ["+52", "(55) 1234-5678", "+525512345678"],
    ["+503", "7123 4567", "+50371234567"], ["+34", "0034 612 345 678", "+34612345678"], ["+44", "07911 123456", "+447911123456"], ["+54", "11 2345 6789", "+541123456789"], ["+57", "300 123 4567", "+573001234567"], ["+598", "099 123 456", "+59899123456"]];
  for (const [pais, escrito, va] of TEL) {
    const E = await abre("/", [{ result: "new", first_name: "Ana", correo: true, wa: false }]); await llena(E.p, { pais: pais, tel: escrito }); await envia(E.p); await estado(E.p);
    assert.deepStrictEqual([E.cuerpos[0].get("phone"), E.cuerpos[0].get("wa_ok")], [va, "1"], escrito); await E.c.close();
  }
  { const E = await abre("/", [{ result: "new" }]); await llena(E.p, { pais: "+34", tel: "5512345678" }); await envia(E.p); await E.p.waitForTimeout(300);
    assert.ok(/Tu número lleva 9 dígitos/.test(await E.p.textContent(boton))); assert.strictEqual(E.cuerpos.length, 0);
    await E.p.waitForTimeout(2600); await E.p.fill(dato("tel"), "612345678"); await E.p.fill(dato("correo"), "ana@"); await envia(E.p); await E.p.waitForTimeout(300);
    assert.ok(/Revisa tu correo/.test(await E.p.textContent(boton))); assert.strictEqual(E.cuerpos.length, 0); await E.c.close(); }
  ok(TEL.length + " formas de escribir el teléfono llegan bien; uno incompleto o un correo a medias se dicen y no salen");

  { const E = await abre("/", [{ result: "new", first_name: "Ana", correo: true, wa: false }]);   // solo nombre y correo: sin número no hay permiso de WhatsApp
    await llena(E.p, { nombre: "Ana" }); await envia(E.p); await estado(E.p);
    assert.deepStrictEqual(["phone", "wa_ok", "first_name", "last_name"].map(function (k) { return E.cuerpos[0].get(k); }), ["", "", "Ana", ""]); await E.c.close();
    const V = await abre("/", [{ result: "new" }]); await V.p.waitForTimeout(300); await envia(V.p); await V.p.waitForTimeout(300);
    assert.ok(/¿Cómo te llamas\?/.test(await V.p.textContent(boton))); await V.p.fill(dato("nombre"), "Ana"); await V.p.waitForTimeout(2700); await envia(V.p); await V.p.waitForTimeout(300);
    assert.ok(/Falta tu correo/.test(await V.p.textContent(boton))); assert.strictEqual(V.cuerpos.length, 0); await V.c.close(); ok("con nombre y correo basta; lo que falte se dice con su nombre"); }

  { const E = await abre("/kids/", [{ result: "new" }]);   // el menú del teléfono abre y cierra
    await E.p.click(".cab-menu"); await E.p.waitForTimeout(500); assert.ok(await E.p.isVisible("#panel a.bt")); assert.strictEqual(await E.p.getAttribute(".cab-menu", "aria-expanded"), "true");
    await E.p.keyboard.press("Escape"); await E.p.waitForTimeout(500); assert.strictEqual(await E.p.getAttribute(".cab-menu", "aria-expanded"), "false"); assert.deepStrictEqual(E.errores, []); await E.c.close(); ok("/kids/: el menú del teléfono abre y cierra"); }

  await b.close(); srv.close();
  console.log("Todo en verde: " + bien + " grupos.");
})().catch(function (e) { console.log("  ✘ " + (e && e.stack || e)); process.exit(1); });
