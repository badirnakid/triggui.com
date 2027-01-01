#!/usr/bin/env python3
"""Los dibujitos del sitio, impresos con una sola tinta, igual que en la app (C1140 y C1142; allá, scripts/casa/tinta.py). Cada marca de teléfono pinta los emojis a su manera; con esta letra salen iguales en todos.
Sale de api/_letras/tinta.ttf (Noto Emoji de una tinta, peso 400, licencia abierta SIL OFL 1.1), la misma con que se dibujan las imágenes de WhatsApp y del correo. Escribe letra/tinta.woff2, solo con los que usan
las páginas, los textos y muestra.json, y su renglón en sitio.css y en letra/letra.css. El 😍 se queda a color: es un botón de la app; y las banderas de la lista de países, que las pinta el teléfono.
Correr cuando prueba-sitio.mjs diga que hay dibujitos nuevos: python3 scripts/tinta.py (pide fonttools y brotli)."""
import json, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTFont
RAIZ = pathlib.Path(__file__).resolve().parents[1]; A_COLOR = {0x1F60D} | set(range(0x1F1E6, 0x1F200))
def usados():
    t = ''.join((RAIZ / f).read_text('utf-8') for f in ('fuente/textos.mjs', 'fuente/plantilla.mjs', 'fuente/gift.mjs', 'fuente/lunes.mjs', 'fuente/legal.mjs', 'gracias.html'))
    for lenguas in json.loads((RAIZ / 'muestra.json').read_text('utf-8')).values():
        for libros in lenguas.values(): t += ''.join(''.join(b['d']) for b in libros)
    return {ord(c) for c in t}
def rangos(u):
    u = sorted(u); r = []; a = b = u[0]
    for x in u[1:]:
        if x == b + 1: b = x; continue
        r.append((a, b)); a = b = x
    r.append((a, b)); return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in r)
if __name__ == '__main__':
    f = TTFont(RAIZ / 'api/_letras/tinta.ttf'); hay = set(f.getBestCmap()); emoji = lambda c: c >= 0x1F000 or 0x2600 <= c <= 0x27BF or 0x2B00 <= c <= 0x2BFF or 0x231A <= c <= 0x23FF
    si = {c for c in usados() if emoji(c)} - A_COLOR - {0x2713}; falta = si - hay
    if falta: raise SystemExit('La letra completa no trae: ' + ' '.join(hex(c) for c in sorted(falta)))
    o = subset.Options(); o.layout_features = ['*']; o.hinting = False; o.notdef_outline = False; s = subset.Subsetter(o); s.populate(unicodes=sorted(si | ({0x200d, 0x2640, 0x2642} & hay))); s.subset(f); f.flavor = 'woff2'; sale = RAIZ / 'letra/tinta.woff2'; f.save(sale)
    cara = f"@font-face{{font-family:'Tinta';font-style:normal;font-weight:400;font-display:swap;src:url(/letra/tinta.woff2) format('woff2');unicode-range:U+200D,{rangos(si)}}}\n"
    for c in ('sitio.css', 'letra/letra.css'):
        p = RAIZ / c; t = p.read_text('utf-8'); t = re.sub(r"@font-face\{font-family:'Tinta';[^}]*\}\n", '', t); k = "@font-face{font-family:'Fredoka';"; i = t.index('\n', t.index(k)) + 1 if '\n' in t[t.index(k):] else len(t); p.write_text(t[:i] + cara + t[i:], 'utf-8')
    print(f'{len(si)} dibujitos, {sale.stat().st_size // 1024} K')
