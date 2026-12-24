#!/usr/bin/env python3
"""从仓库内完整文楷字体提取本项目用到的汉字子集（需要 fonttools 与 brotli）。

用法（在仓库根目录）：
  python3 kimi-k3.2-flash/tools/subset_font.py /path/to/wk-gb2312.woff2
会扫描 src/page.html 与所有 src/*.js 中出现的非 ASCII 字符以及常用标点、数字、ASCII，
输出到 src/assets/wenkai-subset.woff2，随后再运行 python3 kimi-k3.2-flash/build.py 即可。
"""
import string
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / "src"


def main() -> None:
    src_font = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/wk-full.woff2")
    text = (SRC / "page.html").read_text(encoding="utf-8")
    for js in sorted(SRC.glob("*.js")):
        if "vendor" not in str(js):
            text += js.read_text(encoding="utf-8")
    # 预留常用数字、中文数字与标点
    extra = "一二三四五六七八九十百千万零〇年月日时分秒春夏秋冬宋张择端故宫汴京虹桥漕运码头茶酒药正店员外赵太丞孙羊脚"
    chars = {c for c in text if ord(c) >= 32}
    chars.update(string.printable[:95])
    chars.update(extra)
    chars.update("，。；：？！、“”‘’（）《》—·…％＋－→←")
    unicodes = sorted(ord(c) for c in chars if ord(c) >= 32)

    font = TTFont(str(src_font))
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.flavor = "woff2"
    opts.desubroutinize = True
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    out = SRC / "assets" / "wenkai-subset.woff2"
    out.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(str(out))
    print(f"saved {out} ({out.stat().st_size // 1024} KB, {len(unicodes)} codepoints)")


if __name__ == "__main__":
    main()
