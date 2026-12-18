#!/usr/bin/env python3
"""把 src/ 里的模块拼成一个可以离线打开的独立网页 index.html。

用法：  python3 build.py

做的事情只有“拼”：
  * 按 src/page.html 里 <script src> 的顺序把各模块内联进去（dev- 开头的调试模块不带）；
  * style.css 内联，其中的楷体子集字体（assets/wenkai-subset.woff2）转成 data URI；
  * 导航条用的全卷缩略图（assets/nav.jpg）转成 data URI，交给 QM.NAV_SRC；
  * three.js r128（vendor/three.min.js）原样内嵌。
不压缩、不改写代码，所以 index.html 里的每一段都能对回 src/ 里的源文件。
只依赖 Python 3 标准库。
"""
import base64
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'index.html')


def read(name, binary=False):
    with open(os.path.join(SRC, name), 'rb' if binary else 'r', **({} if binary else {'encoding': 'utf8'})) as f:
        return f.read()


def data_uri(name, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(read(name, True)).decode('ascii'))


def inline_script(code):
    # 脚本正文里不能出现 </script
    return code.replace('</script', '<\\/script')


def main():
    page = read('page.html')

    css = read('style.css')
    css = css.replace('url("assets/wenkai-subset.woff2")', 'url("%s")' % data_uri('assets/wenkai-subset.woff2', 'font/woff2'))
    if 'assets/' in css:
        sys.exit('style.css 里还有没内联的资源引用')
    page, n = re.subn(r'<link rel="stylesheet" href="style\.css">', lambda m: '<style>\n' + css + '</style>', page)
    if n != 1:
        sys.exit('page.html 里找不到 style.css 的引用')

    modules = []

    def put(m):
        name = m.group(1)
        if os.path.basename(name).startswith('dev-'):
            return ''
        modules.append(name)
        code = inline_script(read(name))
        head = '<script>/* ==== %s ==== */\n' % name
        if name == '00-core.js':
            head = '<script>window.QM_NAV_SRC = "%s";</script>\n' % data_uri('assets/nav.jpg', 'image/jpeg') + head
        return head + code.rstrip('\n') + '\n</script>'

    page = re.sub(r'<script src="([^"]+)"></script>\n?', lambda m: (put(m) + '\n') if not os.path.basename(m.group(1)).startswith('dev-') else '', page)
    if 'src="' in page:
        sys.exit('还有没内联的外部引用')

    with open(OUT, 'w', encoding='utf8') as f:
        f.write(page)
    print('模块 %d 个：%s' % (len(modules), ' '.join(os.path.basename(m) for m in modules)))
    print('写出 %s  %.1f KB' % (os.path.relpath(OUT, ROOT), os.path.getsize(OUT) / 1024))


if __name__ == '__main__':
    main()
