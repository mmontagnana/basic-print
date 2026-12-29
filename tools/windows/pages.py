"""Opens each printout of a folder in Edge, as the browser would, and writes
beside it its PDF, a picture of the window, and in pages.json what is amiss:
pictures not loaded, diagrams not drawn, errors, KaTeX's fonts missing.

Usage: pages.py <folder of printouts>
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

STATE = """() => ({
    base: document.querySelector('base')?.href,
    heading: document.querySelector('.basicprint-header')?.textContent,
    images: document.images.length,
    imagesMissing: [...document.images].filter(i => !i.naturalWidth).map(i => i.src.slice(0, 200)),
    diagrams: document.querySelectorAll('.mermaid').length,
    diagramsDrawn: document.querySelectorAll('.mermaid svg').length,
    formulas: document.querySelectorAll('.katex').length,
    katexFonts: [...document.fonts].filter(f => f.family.includes('KaTeX') && f.status === 'loaded').length,
    footer: [...document.querySelectorAll('style')].map(s => s.textContent.match(/@bottom-(left|right|center) [^}]*}/g)).flat().filter(Boolean).slice(-3),
})"""


def main(folder: pathlib.Path) -> None:
    report = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='msedge', headless=True)
        for html in sorted(folder.glob('*.html')):
            page = browser.new_page()
            errors: list[str] = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('requestfailed', lambda r: errors.append(f'failed: {r.url[:200]}'))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(html.as_uri(), wait_until='networkidle')
            page.wait_for_timeout(2500)  # Mermaid draws after the load
            report[html.stem] = {**page.evaluate(STATE), 'errors': errors}
            page.pdf(path=html.with_suffix('.pdf'), format='A4', margin={s: '1cm' for s in ('top', 'bottom', 'left', 'right')})
            page.close()
        browser.close()
    (folder / 'pages.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
