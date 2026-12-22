# Builds src/fonts/archivo.woff2 and azeret-mono.woff2 from the Google Fonts sources (OFL 1.1): one variable file per
# typeface with every character the pages use, so a page loads two font files (WSZ-049, D-51). The static files before them
# lacked Ω, the square root and † and came as 8 to 12 downloads a page.
#   https://github.com/google/fonts/tree/main/ofl/archivo · https://github.com/google/fonts/tree/main/ofl/azeretmono
#   pip install fonttools brotli
#   python3 scripts/build-fonts.py "Archivo[wdth,wght].ttf" "AzeretMono[wght].ttf" src/fonts
import io, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
U = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | set(range(0x2010, 0x2016)) | set(range(0x2070, 0x208F))
U |= {ord(c) for c in 'ĆćČčĐđŠšŽžıŒœˆ˚˜ΔΩπ‘’‚“”„†‡•…‰′″⁄€™Ω←↑→↓∆−∕√∞≈≠≤≥⅛⅜⅝⅞\u2009'}
for src, limits, name in ((sys.argv[1], {'wdth': 100, 'wght': (400, 800)}, 'archivo'), (sys.argv[2], {'wght': (400, 700)}, 'azeret-mono')):
    whole = io.BytesIO()
    instancer.instantiateVariableFont(TTFont(src), limits).save(whole)
    f = TTFont(io.BytesIO(whole.getvalue()))
    o = subset.Options()
    o.layout_features = ['*']
    o.name_IDs = ['*']
    o.notdef_outline = True
    o.hinting = False
    s = subset.Subsetter(o)
    s.populate(unicodes=U)
    s.subset(f)
    f.flavor = 'woff2'
    out = os.path.join(sys.argv[3], f'{name}.woff2')
    f.save(out)
    g = TTFont(out)
    print(name, os.path.getsize(out), 'bytes,', len(g.getBestCmap()), 'characters,', [(a.axisTag, a.minValue, a.maxValue) for a in g['fvar'].axes])
