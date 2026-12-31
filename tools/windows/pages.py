"""Opens each printout of a folder in Edge, as the browser would, and writes
beside it its PDF, and in pages.json what it found.
Fails when something is amiss there or in printed.json: a picture not loaded, an
error, KaTeX's fonts missing, a file no program opened.

Usage: pages.py <folder of printouts>
"""
import asyncio
import json
import pathlib
import sys

from playwright.async_api import Browser, async_playwright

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


async def render(browser: Browser, html: pathlib.Path) -> dict:
    page = await browser.new_page()
    errors: list[str] = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: errors.append(f'failed: {r.url[:200]}'))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    await page.goto(html.as_uri(), wait_until='networkidle')
    await page.wait_for_timeout(2500)  # Mermaid draws after the load
    state = await page.evaluate(STATE)
    await page.pdf(path=html.with_suffix('.pdf'), format='A4', margin={s: '1cm' for s in ('top', 'bottom', 'left', 'right')})
    await page.close()
    return {**state, 'errors': errors}


def problems(pages: dict, printed: list[dict]) -> list[str]:
    wrong = [f"{p['label']}: {p['error']}" for p in printed if p.get('error')]
    wrong += [f"{p['label']}: opened in no program" for p in printed if p.get('opened') == []]
    wrong += [f"{p['label']}: not printed" for p in printed if p.get('made') == [] and p['label'] != 'open-pdf']
    wrong += [f"{p['label']}: opened in {p['opened'][0][:60]}, not in the default browser" for p in printed
              if p['label'] == 'open-default' and p.get('opened') and not p['opened'][0].startswith('chrome.exe')]
    for name, page in pages.items():
        wrong += [f'{name}: picture missing, {src}' for src in page['imagesMissing']]
        # The samples have one diagram wrong on purpose.
        wrong += [f'{name}: {error[:300]}' for error in page['errors'] if 'Parse error on line 3' not in error]
        if page['formulas'] and not page['katexFonts']:
            wrong.append(f"{name}: KaTeX's fonts missing")
    return wrong


async def main(folder: pathlib.Path) -> None:
    pages = sorted(folder.glob('*.html'))
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='msedge', headless=True)
        states = await asyncio.gather(*(render(browser, html) for html in pages))
        await browser.close()
    report = {html.stem: state for html, state in zip(pages, states)}
    (folder / 'pages.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    wrong = problems(report, json.loads((folder / 'printed.json').read_text(encoding='utf-8')))
    print('\n'.join(f'::error::{line}' for line in wrong) or 'Nothing amiss.')
    sys.exit(1 if wrong else 0)


if __name__ == '__main__':
    asyncio.run(main(pathlib.Path(sys.argv[1])))
