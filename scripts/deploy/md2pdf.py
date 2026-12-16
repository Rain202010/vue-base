#!/usr/bin/env python3
"""将 docs/车辆管理系统-部署文档.md 转换为 PDF。

用法：
  python3 scripts/deploy/md2pdf.py [markdown路径]

默认转换 docs/车辆管理系统-部署文档.md，输出同名 .pdf 到 docs/。
依赖：python markdown 库 + Chrome（无头模式打印 PDF）。
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MD = ROOT / "docs" / "车辆管理系统-部署文档.md"
CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
]

STYLE = """
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 10.5pt; line-height: 1.75; color: #2c3e50; margin: 0;
  }
  h1 { font-size: 20pt; text-align: center; margin: 0 0 6pt; color: #1a1a1a; letter-spacing: 1px; }
  h2 { font-size: 14pt; color: #1f3a5f; border-bottom: 2px solid #2f5e94; padding-bottom: 4pt; margin: 22pt 0 10pt; page-break-after: avoid; }
  h3 { font-size: 12pt; color: #2f5e94; margin: 14pt 0 6pt; page-break-after: avoid; }
  p { margin: 6pt 0; }
  blockquote { margin: 8pt 0; padding: 6pt 12pt; background: #fff8e6; border-left: 4px solid #e6a23c; color: #6b5900; border-radius: 0 4px 4px 0; }
  blockquote p { margin: 3pt 0; }
  table { width: 100%; border-collapse: collapse; margin: 8pt 0; font-size: 9.5pt; page-break-inside: avoid; }
  th, td { border: 1px solid #d4dbe4; padding: 5pt 8pt; text-align: left; vertical-align: top; }
  th { background: #eef3f9; color: #1f3a5f; font-weight: 600; }
  tr:nth-child(even) td { background: #f8fafc; }
  code { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 9pt; background: #f0f2f5; color: #c0392b; padding: 1pt 4pt; border-radius: 3px; }
  pre { background: #282c34; color: #abb2bf; padding: 10pt 14pt; border-radius: 6px; overflow-x: hidden; margin: 8pt 0; white-space: pre-wrap; word-wrap: break-word; }
  pre code { background: none; color: #abb2bf; padding: 0; font-size: 8.5pt; }
  ul, ol { margin: 6pt 0; padding-left: 22pt; }
  li { margin: 3pt 0; }
  hr { border: none; border-top: 1px solid #d4dbe4; margin: 16pt 0; }
  strong { color: #1a1a1a; }
"""


def find_chrome() -> Path:
    for path in CHROME_CANDIDATES:
        if Path(path).exists():
            return Path(path)
    sys.exit("未找到 Chrome，请修改脚本中 CHROME_CANDIDATES 指向浏览器可执行文件")


def main() -> None:
    md_path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_MD
    pdf_path = md_path.with_suffix(".pdf")
    html_path = md_path.with_suffix(".html")

    body = markdown.Markdown(extensions=["tables", "fenced_code"]).convert(
        md_path.read_text(encoding="utf-8")
    )
    html = (
        f'<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
        f"<title>{md_path.stem}</title><style>{STYLE}</style></head>"
        f"<body>{body}</body></html>"
    )
    html_path.write_text(html, encoding="utf-8")

    chrome = find_chrome()
    result = subprocess.run(
        [
            str(chrome), "--headless", "--disable-gpu", "--no-sandbox",
            "--no-pdf-header-footer",
            f"--print-to-pdf={pdf_path}",
            html_path.as_uri(),
        ],
        capture_output=True, text=True,
    )
    if not pdf_path.exists():
        sys.exit(f"PDF 生成失败：{result.stderr[-500:]}")

    html_path.unlink(missing_ok=True)  # 清理中间 HTML
    print(f"PDF 已生成: {pdf_path}")


if __name__ == "__main__":
    main()
