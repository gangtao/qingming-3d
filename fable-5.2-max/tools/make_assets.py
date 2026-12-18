#!/usr/bin/env python3
"""生成 src/assets/ 里的两个内嵌资源（改了界面文字或招牌文字之后才需要重跑）：

  nav.jpg              底部导航条用的原画全卷缩略图（取自 ref/overview.jpg 的画心部分）
  wenkai-subset.woff2  霞鹜文楷的子集，只含页面里用到的字

用法：
  pip install pillow fonttools brotli
  python3 tools/make_assets.py /path/to/LXGWWenKai-Regular.ttf
  python3 build.py

字体文件不在仓库里，需自行下载霞鹜文楷（SIL OFL 1.1）。
"""
import os
import re
import struct
import sys

from PIL import Image
from fontTools import subset
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'src')
REF = os.path.join(HERE, '..', '..', 'ref', 'overview.jpg')
UMIN, UMAX = 128, 5874          # 画心在 overview.jpg 里的左右边界（同 02-world.js 的 QM.UMIN / QM.UMAX）

if len(sys.argv) < 2:
    sys.exit(__doc__)
FONT = sys.argv[1]
os.makedirs(os.path.join(SRC, 'assets'), exist_ok=True)

# ---------- 导航条缩略图 ----------
im = Image.open(REF).convert('RGB')
W, H = im.size
nav = im.crop((UMIN, 0, UMAX, H)).resize((2400, round(2400 * H / (UMAX - UMIN))), Image.LANCZOS)
nav_path = os.path.join(SRC, 'assets', 'nav.jpg')
nav.save(nav_path, quality=70, optimize=True, progressive=True)
print('nav.jpg', nav.size, os.path.getsize(nav_path), 'bytes')

# ---------- 收集用到的字：各模块字符串字面量里的非 ASCII 字符，加上 page.html 的正文 ----------
def strip_comments(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    return re.sub(r'(^|[^:\'"\\])//[^\n]*', r'\1', s)

chars = set()
for fn in sorted(os.listdir(SRC)):
    p = os.path.join(SRC, fn)
    if fn.endswith('.js') and not fn.startswith('dev-'):
        s = strip_comments(open(p, encoding='utf8').read())
        for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"", s):
            t = m.group(1) or m.group(2) or ''
            chars.update(c for c in t if ord(c) > 0x7f)
    elif fn.endswith('.html'):
        s = re.sub(r'<!--.*?-->', '', open(p, encoding='utf8').read(), flags=re.S)
        chars.update(c for c in s if ord(c) > 0x7f)
chars.update('0123456789%+-·、，。；：“”（）—…')
text = ''.join(sorted(chars))
print('glyphs', len(text))

# ---------- 字体子集 ----------
opt = subset.Options()
opt.flavor = 'woff2'
opt.layout_features = []
opt.hinting = False
opt.desubroutinize = True
opt.name_IDs = [1, 2]
opt.notdef_outline = True
opt.glyph_names = False

f = TTFont(FONT, lazy=True, recalcTimestamp=False)   # 不改时间戳，同样的输入得到同样的字节
# 原字体 cmap 的 format 4 子表长度字段溢出（超过 64K），fontTools 解不开：
# 只留 format 12 子表来做子集，做完再补一张只含 BMP 的 format 4。
raw = f.reader['cmap']
n = struct.unpack('>HH', raw[:4])[1]
keep = []
for i in range(n):
    pid, eid, off = struct.unpack('>HHL', raw[4 + i * 8:12 + i * 8])
    if struct.unpack('>H', raw[off:off + 2])[0] == 12:
        ln = struct.unpack('>L', raw[off + 4:off + 8])[0]
        keep.append((pid, eid, raw[off:off + ln]))
hdr = struct.pack('>HH', 0, len(keep))
pos = 4 + 8 * len(keep)
body = b''
for pid, eid, d in keep:
    hdr += struct.pack('>HHL', pid, eid, pos + len(body))
    body += d
t = newTable('cmap')
t.decompile(hdr + body, f)
f['cmap'] = t

sub = subset.Subsetter(opt)
sub.populate(text=text)
sub.subset(f)

best = f.getBestCmap()
c4 = CmapSubtable.newSubtable(4)
c4.platformID = 3
c4.platEncID = 1
c4.language = 0
c4.cmap = {k: v for k, v in best.items() if k < 0x10000}
f['cmap'].tables.append(c4)

missing = [c for c in text if ord(c) not in f.getBestCmap()]
if missing:
    print('字体里没有这些字：', ''.join(missing))
out = os.path.join(SRC, 'assets', 'wenkai-subset.woff2')
f.flavor = 'woff2'
f.save(out)
print('wenkai-subset.woff2', os.path.getsize(out), 'bytes')
