"""Run python3 gpt-6-3-astra-xhigh/build.py. Pass --font after changing Chinese text."""
from pathlib import Path
import sys, re, base64

here = Path(__file__).resolve().parent
src = here / 'src'
vendor = here.parent / 'fable-5.2/src/vendor'
font = here / 'wenkai.woff2'
page = (src/'page.html').read_text()
code = '\n'.join(f.read_text() for f in sorted(src.glob('*.js')))
if '--font' in sys.argv:
    from fontTools import subset
    chars = ''.join(sorted(set(re.findall(r'[\u3000-\u9fff，；：。·]', page + code))))
    subset.main([str(vendor/'wk-gb2312.woff2'), '--text='+chars, '--flavor=woff2',
                 '--output-file='+str(font), '--no-hinting'])
def encode(path):
    return base64.b64encode(path.read_bytes()).decode()
page = (page.replace('@FONT@', encode(font))
            .replace('@ART@', encode(here.parent/'ref/overview.jpg'))
            .replace('@THREE@', (vendor/'three.min.js').read_text())
            .replace('@CODE@', code))
(here/'index.html').write_text(page)
print('index.html', len(page.encode()), 'bytes')
