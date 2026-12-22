#!/usr/bin/env python3
"""把 src/ 拼成单页 index.html。用法：python3 build.py
首次裁字需要 fonttools 与 brotli；若 assets/wenkai-full.woff2 不在，就直接用已裁好的 assets/wenkai.woff2。"""
import base64, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent
A, S = D / 'assets', D / 'src'
mods = sorted(S.glob('[0-9]*.js'))
js = '\n'.join(p.read_text('utf8') for p in mods)
tpl = (S / 'index.tpl.html').read_text('utf8')
chars = sorted({c for c in js + tpl if ord(c) > 0x7f} | {chr(i) for i in range(0x20, 0x7f)})
full, sub = A / 'wenkai-full.woff2', A / 'wenkai.woff2'
if full.exists():
    from fontTools import subset
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.hinting = False
    # 注释里的字不必带上：只收字符串与界面里出现的字
    text = re.sub(r'//[^\n]*', '', js) + tpl
    f = subset.load_font(str(full), o); s = subset.Subsetter(o)
    keep = {c for c in text if ord(c) > 0x7f} | {chr(i) for i in range(0x20, 0x7f)}
    cm = f.getBestCmap(); miss = [c for c in keep if ord(c) not in cm]
    if miss := [c for c in miss if c != '°']: print('字体里没有的字：', ''.join(sorted(miss)))
    s.populate(text=''.join(keep)); s.subset(f); subset.save_font(f, str(sub), o)
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
out = tpl
for k, v in {'%%FONT%%': b64(sub), '%%THUMB%%': b64(A / 'thumb.jpg'), '%%THREE%%': (A / 'three.min.js').read_text('utf8').replace('</script', '<\\/script'), '%%APP%%': '(()=>{\n' + js.replace('</script', '<\\/script') + '\n})();'}.items():
    out = out.replace(k, v)
(D / 'index.html').write_text(out, 'utf8')
print('index.html', round((D / 'index.html').stat().st_size / 1024), 'KB；字体', round(sub.stat().st_size / 1024), 'KB；模块', len(mods))
