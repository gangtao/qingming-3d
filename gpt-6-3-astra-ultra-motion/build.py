"""Pack the scroll and its local assets into one file. No JS toolchain required."""
from pathlib import Path
import argparse
import base64
import re

root = Path(__file__).resolve().parent
src = root / 'src'
vendor = root.parent / 'fable-5.2' / 'src' / 'vendor'
font = root / 'wenkai.woff2'
modules = ('studio', 'light', 'land', 'life', 'architecture', 'trees',
           'bridge', 'boats', 'traffic', 'navigation', 'country', 'quays', 'city', 'explore')
parser = argparse.ArgumentParser()
parser.add_argument('--font', action='store_true', help='Regenerate WenKai with fonttools + brotli')
args = parser.parse_args()


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


page = (src / 'page.html').read_text(encoding='utf-8')
code = '\n'.join((src / (m + '.js')).read_text(encoding='utf-8') for m in modules)
if args.font or not font.exists():
    from fontTools import subset
    from fontTools.ttLib import TTFont
    face = TTFont(vendor / 'wk-gb2312.woff2')
    copy = re.sub(r'//[^\n]*', '', code)
    chars = set(re.findall(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef·—]', page + copy))
    chars.update('0123456789+- ')
    missing = chars - set(map(chr, face.getBestCmap()))
    if missing:
        print('Missing glyphs:', ''.join(sorted(missing)))
    options = subset.Options()
    options.name_IDs = ['*']
    cutter = subset.Subsetter(options)
    cutter.populate(text=''.join(sorted(chars)))
    cutter.subset(face)
    face.flavor = 'woff2'
    face.recalcTimestamp = False
    face.save(font)

for key, data in [('FONT', encode(font)), ('SCROLL', encode(root.parent / 'ref/overview.jpg')),
                  ('LIBRARY', (vendor / 'three.min.js').read_text(encoding='utf-8')), ('CODE', code)]:
    page = page.replace('<!--'+key+'-->', data)
out = root / 'index.html'
out.write_text(page, encoding='utf-8')
print(out, out.stat().st_size)
