#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 src/ 下的模块拼成单页 index.html。用法：在本目录里执行  python3 build.py
只依赖标准库；若旁边有完整字体且装了 fonttools，会顺便按用到的字重裁字体。"""
import base64, glob, io, os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()
b64 = lambda p: base64.b64encode(open(os.path.join(ROOT, p), 'rb').read()).decode()
FONT = 'assets/wk-subset.woff2'
FULL = next((p for p in (os.environ.get('WK_FONT', ''), os.path.join(ROOT, 'assets/wk-gb2312.woff2'), os.path.join(ROOT, '../kit/wk-gb2312.woff2')) if p and os.path.exists(p)), None)

mods = sorted(glob.glob(os.path.join(ROOT, 'src/[0-9][0-9]-*.js')))
js = '\n'.join(open(m, encoding='utf8').read() for m in mods)
html_src = rd('src/template.html') + rd('src/body.html') + rd('src/style.css')
strip = re.sub(r'/\*.*?\*/', '', js, flags=re.S); strip = re.sub(r'(?m)(?<![:"\'])//.*$', '', strip)
chars = sorted(set(c for c in strip + html_src if (ord(c) > 0x2e7f and c != '\u3000') or c in '·—“”‘’…、，。：；！？（）') | set('0123456789.%/ -+ShiftWebGL'))

def subset():
    if not FULL:
        print('  未找到完整字体，沿用', FONT); return
    try:
        from fontTools import subset as S
        from fontTools.ttLib import TTFont
    except ImportError:
        print('  未装 fonttools，沿用', FONT); return
    o = S.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.desubroutinize = True; o.name_IDs = [1, 2]; o.notdef_outline = True
    f = S.load_font(FULL, o); cmap = f.getBestCmap(); miss = [c for c in chars if ord(c) not in cmap]
    if miss: print('  字体里没有：', ''.join(miss))
    s = S.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f); S.save_font(f, os.path.join(ROOT, FONT), o)
    print('  字体裁到 %d 字，%.0f KB' % (len(chars), os.path.getsize(os.path.join(ROOT, FONT)) / 1024))
subset()
css_font = "@font-face{font-family:'QMKai';src:url(data:font/woff2;base64,%s) format('woff2');font-display:block}" % b64(FONT)
page = rd('src/template.html')
def put(tag, val):
    global page
    assert tag in page, tag
    page = page.replace(tag, val, 1)
nav = 'assets/nav.jpg'
put('/*__CSS__*/', rd('src/style.css')); put('/*__BODY__*/', rd('src/body.html')); put('/*__FONT__*/', css_font)
put('/*__JS__*/', js.replace('</script', '<\\/script')); put('/*__NAV__*/', 'data:image/jpeg;base64,' + b64(nav)); put('/*__THREE__*/', rd('assets/three.min.js').replace('</script', '<\\/script'))
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf8').write(page)
print('  index.html %.2f MB，模块 %d 个，脚本 %d 行' % (len(page.encode()) / 1048576, len(mods), js.count('\n')))
