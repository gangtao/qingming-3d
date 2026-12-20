"""Pack the modular source and local assets into one offline HTML file. Standard library only."""
from pathlib import Path
import base64

root = Path(__file__).resolve().parent
src = root / 'src'
vendor = root.parent / 'fable-5.2' / 'src' / 'vendor'
modules = ('core', 'world', 'arch', 'nature', 'actors', 'boats', 'layout', 'motion', 'view', 'main')


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


page = (src / 'page.html').read_text(encoding='utf-8')
code = '\n'.join((src / (m + '.js')).read_text(encoding='utf-8') for m in modules)

for key, data in [('FONT', encode(vendor / 'wk-gb2312.woff2')),
                  ('SCROLL', encode(root.parent / 'ref/overview.jpg')),
                  ('LIBRARY', (vendor / 'three.min.js').read_text(encoding='utf-8')),
                  ('CODE', code)]:
    token = '<!--' + key + '-->'
    if token not in page:
        raise SystemExit('placeholder missing: ' + key)
    page = page.replace(token, data)

out = root / 'index.html'
out.write_text(page, encoding='utf-8')
print(out, out.stat().st_size)
