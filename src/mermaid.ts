import { escapeHtml } from './html';

// The built-in mermaid extension turns a ```mermaid fence into
// `<pre class="mermaid" style="all: unset;">`, its source escaped inside.
// Without that extension the fence is an ordinary code block, the language
// unknown to the highlighter, so its text comes back escaped and unspanned.
// The plugin also takes a `::: mermaid` container, and gives it the final
// shape already: it only needs counting.
const FROM_CONTAINER = /<div class="mermaid">([\s\S]*?)<\/div>/g;
const FROM_PLUGIN = /<pre class="mermaid"[^>]*>([\s\S]*?)<\/pre>/g;
const FROM_FENCE = /<pre><code[^>]*class="[^"]*\blanguage-mermaid\b[^"]*"[^>]*>([\s\S]*?)<\/code><\/pre>/g;

/**
 * Gives every Mermaid diagram one shape, a `<div class="mermaid">` holding its
 * escaped source, for the script in the printout to draw. `all: unset` goes
 * with the plugin's wrapper: it would leave the drawing inline in the text.
 */
export function transformMermaid(html: string): { html: string; diagrams: number } {
	let diagrams = 0;
	const wrap = (_: string, source: string) => {
		diagrams++;
		return `<div class="mermaid">${source.replace(/\n+$/, '')}</div>`;
	};
	const out = html.replace(FROM_CONTAINER, wrap).replace(FROM_PLUGIN, wrap).replace(FROM_FENCE, wrap);
	return { html: out, diagrams };
}

/**
 * A diagram that names its own theme, in its front matter or in an `%%{init}`
 * directive. Mermaid lays the page's theme variables over whatever theme a
 * diagram picks, so such a diagram is drawn without the colour theme's, or it
 * would come out a mix of the two.
 */
export const OWN_THEME = /^\s*---[\s\S]*?^\s*theme\s*:|%%\{[\s\S]*?\btheme['"]?\s*:/m;

/**
 * Draws the diagrams once the page has loaded, so fonts are in when Mermaid
 * measures its labels. `basicprintReady` is what the automatic print waits on:
 * the dialog freezes the page as it stands, and a diagram not yet drawn would
 * print as its source. Labels are set in the system font, as the text is, and at
 * the size given, not Mermaid's Trebuchet at 16 px, so that a diagram's natural
 * width is in proportion to the text around it. No quotes in the font list:
 * Mermaid drops every theme variable when one of them holds one. The `classic`
 * look and the subgraph title margins are what VS Code's preview asks of
 * Mermaid 12, whose own default look adds shadows and rounded corners.
 *
 * With a colour theme's variables, Mermaid starts from its `base` theme, the
 * one meant to be recoloured, as VS Code's preview does; without, from its
 * `default`; in black and white, from its `neutral`, all greys. Diagrams are drawn one at a time, each with the settings it calls
 * for, and under ids of their own, as the preview does too: `mermaid.run` would
 * number every batch from zero, and its default, the time in milliseconds,
 * gives two diagrams drawn within the same one the same id, the second drawn
 * into the first one's place. A diagram Mermaid cannot read stays as its
 * source, which `mermaid.css` sets as code.
 */
/**
 * C4 diagrams take their colours from settings of their own, blues, not from
 * the theme: in black and white, greys as dark, so their white labels stay
 * legible. The external elements are greys already.
 */
const C4_GREYS = Object.fromEntries(([
	['person', '#3a3a3a', '#2b2b2b'],
	['system', '#555555', '#444444'],
	['container', '#6e6e6e', '#5c5c5c'],
	['component', '#8c8c8c', '#7a7a7a'],
] as const).flatMap(([element, background, border]) => ['', '_db', '_queue'].flatMap(kind => [
	[`${element}${kind}_bg_color`, background],
	[`${element}${kind}_border_color`, border],
])));

export function mermaidScripts(scriptUrl: string, fontSize: number, colors?: Record<string, string> | 'monochrome'): string {
	// No quotes: Mermaid discards every theme variable when one holds a quote.
	const font = { fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif', fontSize: `${fontSize}pt` };
	const common = { startOnLoad: false, look: 'classic', flowchart: { subGraphTitleMargin: { top: 8, bottom: 8 } } };
	const theme = colors === 'monochrome' ? 'neutral' : colors ? 'base' : 'default';
	const variables = typeof colors === 'object' ? colors : {};
	const coloured = { ...common, theme, themeVariables: { ...variables, ...font }, ...(colors === 'monochrome' ? { c4: C4_GREYS } : {}) };
	const own = { ...common, theme: 'default', themeVariables: font };
	const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
	return `<script src="${escapeHtml(scriptUrl)}"></script>
<script>
const coloured = ${json(coloured)};
const own = ${json(own)};
// Now, not on load: Mermaid draws every .mermaid on load by itself unless told not to before.
mermaid.initialize(coloured);
const drawn = new Promise(resolve => addEventListener('load', resolve)).then(async () => {
	const diagrams = document.querySelectorAll('.mermaid');
	for (let i = 0; i < diagrams.length; i++) {
		const source = diagrams[i].textContent.trim();
		mermaid.initialize(${OWN_THEME}.test(source) ? own : coloured);
		try {
			const { svg, bindFunctions } = await mermaid.render(\`basicprint-mermaid-\${i}\`, source);
			diagrams[i].innerHTML = svg;
			bindFunctions?.(diagrams[i]);
			diagrams[i].setAttribute('data-processed', 'true');
		} catch (error) {
			// Mermaid may leave its error drawing behind, in a scratch element at the end of the page.
			document.getElementById(\`dbasicprint-mermaid-\${i}\`)?.remove();
			console.error(error);
		}
	}
});
window.basicprintReady = Promise.all([window.basicprintReady, drawn]);
</script>`;
}
