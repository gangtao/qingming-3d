#!/usr/bin/env python3
"""只用 Python 标准库把 kimi-k3.2-flash/src 的模块与仓库素材拼成离线单页 index.html。

顺序固定的模块都在同一个 IIFE 作用域里拼接；three.js r128、霞鹜文楷子集字体
和 ref/overview.jpg 全部内嵌，运行时不发起任何网络请求。
"""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
SRC = ROOT / "src"

MODULES = [
    "00-core.js",
    "10-world.js",
    "20-arch.js",
    "25-nature.js",
    "30-actors.js",
    "40-boats.js",
    "50-layout.js",
    "60-motion.js",
    "70-view.js",
    "80-main.js",
]


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def main() -> None:
    tpl = (SRC / "page.html").read_text(encoding="utf-8")
    lib = (SRC / "vendor" / "three.min.js").read_text(encoding="utf-8")
    # 防止 three.js 内部字符串意外提前闭合 script 标签
    lib = lib.replace("</script>", "<\\/script>")
    code = "\n\n".join(
        "// ==== " + name + " ====\n" + (SRC / name).read_text(encoding="utf-8")
        for name in MODULES
    )
    code = code.replace("</script>", "<\\/script>")
    html = (
        tpl.replace("<!--FONT-->", b64(SRC / "assets" / "wenkai-subset.woff2"))
        .replace("<!--SCROLL-->", b64(REPO / "ref" / "overview.jpg"))
        .replace("/*LIBRARY*/", lib)
        .replace("/*CODE*/", code)
    )
    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()
