"""Opens each printout of a folder in Edge, as the browser would, and writes
beside it its PDF, and in pages.json what is amiss:
pictures not loaded, diagrams not drawn, errors, KaTeX's fonts missing.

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


async def main(folder: pathlib.Path) -> None:
    pages = sorted(folder.glob('*.html'))
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='msedge', headless=True)
        states = await asyncio.gather(*(render(browser, html) for html in pages))
        await browser.close()
    report = {html.stem: state for html, state in zip(pages, states)}
    (folder / 'pages.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    asyncio.run(main(pathlib.Path(sys.argv[1])))
