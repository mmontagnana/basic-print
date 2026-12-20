"""The first page of each printout in a folder, as a PNG with a frame and a
shadow on a transparent background, so that it shows on a dark page too.

Usage: pictures.py <folder of printouts> <folder for the pictures>
"""
import base64
import pathlib
import subprocess
import sys

from playwright.sync_api import sync_playwright

NAMES = {
    'order-pipeline.md': 'markdown',
    'orders.csv': 'csv',
    'diff.ts': 'source',
    'open.ts': 'diff',
}

FRAME = """<!doctype html><body style="margin:0;background:transparent">
<div style="display:inline-block;padding:24px"><img src="data:image/png;base64,{data}" style="display:block;width:{width}px;
border:1px solid #d0d7de;box-shadow:0 4px 16px rgba(0,0,0,.18)"></div></body>"""


def main(source: pathlib.Path, target: pathlib.Path) -> None:
    target.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='msedge', headless=True)
        for html in sorted(source.glob('*.html')):
            name = NAMES[html.stem]
            page = browser.new_page()
            page.goto(html.as_uri(), wait_until='networkidle')
            page.wait_for_timeout(2500)  # Mermaid draws after the load
            pdf = html.with_suffix('.pdf')
            page.pdf(path=pdf, format='A4', margin={side: '1cm' for side in ('top', 'bottom', 'left', 'right')})
            page.close()
            # 110 dpi, 910 px wide: shown two to a row, at half their size, sharp on a retina screen.
            subprocess.run(['pdftoppm', '-png', '-r', '110', '-singlefile', '-f', '1', '-l', '1',
                            pdf, html.with_suffix('')], check=True)
            data = base64.b64encode(html.with_suffix('.png').read_bytes()).decode()
            frame = browser.new_page()
            frame.set_content(FRAME.format(data=data, width=910))
            frame.locator('div').screenshot(path=target / f'{name}.png', omit_background=True)
            frame.close()
            print(target / f'{name}.png')
        browser.close()


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]))
