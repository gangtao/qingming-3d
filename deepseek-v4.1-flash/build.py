"""Pack the scroll and its local assets into one offline HTML file. No JS toolchain required."""
from pathlib import Path
import base64

root = Path(__file__).resolve().parent
src = root / 'src'
vendor = root.parent / 'fable-5.2' / 'src' / 'vendor'
modules = ('00-core', '01-world', '02-buildings', '03-trees', '04-life', '05-boats',
           '06-scenes', '07-sim', '08-camera', '09-ui', '10-main')


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


page = (src / 'page.html').read_text(encoding='utf-8')
code = '\n'.join((src / (m + '.js')).read_text(encoding='utf-8') for m in modules)

for key, data in [('FONT', encode(vendor / 'wk-gb2312.woff2')),
                  ('SCROLL', encode(root.parent / 'ref/overview.jpg')),
                  ('LIBRARY', (vendor / 'three.min.js').read_text(encoding='utf-8')),
                  ('CODE', code)]:
    if '<!--' + key + '-->' not in page:
        raise SystemExit('placeholder missing: ' + key)
    page = page.replace('<!--' + key + '-->', data)

out = root / 'index.html'
out.write_text(page, encoding='utf-8')
print(out, out.stat().st_size)
