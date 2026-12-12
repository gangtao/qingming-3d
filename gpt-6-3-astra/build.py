"""Assemble a file:// compatible edition from local assets."""
from pathlib import Path
from base64 import b64encode

root = Path(__file__).resolve().parent
src = root / 'src'
page = (src / 'page.html').read_text()
for key, path in [('font','gpt-6-astra/wenkai-subset.woff2'), ('map','ref/overview.jpg')]:
    page = page.replace('@'+key+'@', b64encode((root.parent / path).read_bytes()).decode())
lib = (root.parent / 'fable-5.2-oneshot/src/assets/three.min.js').read_text()
modules = 'studio land figures buildings river villages quays capital controls'.split()
code = '\n'.join((src / (name+'.js')).read_text() for name in modules)
(root / 'index.html').write_text(page.replace('@three@', lib).replace('@code@',code))
