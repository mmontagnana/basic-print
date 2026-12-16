/**
 * Formulas come from the built-in markdown-math as KaTeX markup: HTML set in
 * KaTeX's fonts, and MathML beside it for screen readers. The HTML needs
 * KaTeX's stylesheet and fonts, which VS Code ships with that extension and
 * links into its preview; the printout links the same ones, so paper and
 * preview are drawn by one KaTeX.
 */

export function hasMath(html: string): boolean {
	return /class="katex[ "]/.test(html);
}

/**
 * The stylesheet in `markdown.previewStyles` of markdown-math's manifest that
 * is KaTeX's own, relative to the extension's folder.
 */
export function katexStylesheet(manifest: unknown): string | undefined {
	const styles = (manifest as { contributes?: Record<string, unknown> })?.contributes?.['markdown.previewStyles'];
	return Array.isArray(styles)
		? styles.find((style): style is string => typeof style === 'string' && /katex[^/]*\.css$/.test(style))
		: undefined;
}

/**
 * The styles of a page with formulas: KaTeX's stylesheet, from its URL, then
 * ours. Without KaTeX's, the browser is left to draw the MathML on its own,
 * and the HTML, unstyled, is hidden: else every formula would print twice.
 */
export function mathStyles(katexCssUrl: string | undefined, ownCss: string): string[] {
	return katexCssUrl
		? [`@import url("${katexCssUrl}");`, ownCss]
		: ['.katex-html { display: none; }'];
}

/**
 * A display formula wider than the page would be cut at its edge: it is shrunk
 * to fit instead. Its natural width is measured once, in ems, in KaTeX's fonts;
 * the stylesheet then sizes it from the width of the page it lands on, the
 * window's or the paper's. An equation number sits at the right, the formula
 * centred, so the number counts twice.
 */
export const FIT_SCRIPT = `<script>
window.basicprintReady = Promise.all([
	window.basicprintReady,
	new Promise(resolve => addEventListener('load', resolve)).then(() => document.fonts.ready).then(() => {
		for (const katex of document.querySelectorAll('.katex-display > .katex')) {
			const html = katex.querySelector('.katex-html');
			if (!html) {
				continue;
			}
			html.style.width = 'max-content';
			const tag = html.querySelector('.tag');
			const width = html.getBoundingClientRect().width + (tag ? 2 * tag.getBoundingClientRect().width : 0);
			html.style.width = '';
			katex.style.setProperty('--basicprint-ems', String(width / parseFloat(getComputedStyle(katex).fontSize)));
		}
	}),
]);
</script>`;
