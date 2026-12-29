// ✂️ _renglon.js · Las palabras chicas se quedan con la que sigue: un renglón nunca acaba en «de» ni en «the». Es `junta`, de la app (triggui-app, scripts/libro/libro.js). `cabe`: cuántas letras entran en un
// renglón con esa letra; `talla`, el tamaño que le toca a una línea por su largo, y con él, cuántas letras le caben en un teléfono.
const LIGERA = /^(a|al|con|de|del|e|el|en|la|las|le|les|lo|los|más|me|mi|mis|ni|no|nos|o|para|por|que|se|sí|si|sin|su|sus|te|tu|tus|u|un|una|unas|unos|y|ya|an|and|as|at|but|by|for|from|he|her|his|i|if|in|is|it|its|my|not|of|on|or|our|she|so|that|the|their|they|to|up|was|we|with|you|your)$/i;
const solo = (x) => x.replace(/\*/g, '');
export function junta(t, cabe) {
  const w = t.split(' '), r = [];
  for (let e = w.length - 1, s; e >= 0; e = s - 1) { s = e; while (s > 0 && LIGERA.test(solo(w[s - 1])) && solo(w.slice(s - 1, e + 1).join(' ')).length <= cabe + (w[s - 1].length === 1)) s--; r.unshift(w.slice(s, e + 1).join('\u00a0')); }
  return r.join(' ');
}
export function talla(t) { const n = solo(t).length; return n <= 26 ? ['corta', 12] : n <= 46 ? ['media', 13] : n > 70 ? ['larga', 17] : ['', 15]; }
