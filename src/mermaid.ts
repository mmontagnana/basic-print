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
 * Draws the diagrams once the page has loaded, so fonts are in when Mermaid
 * measures its labels. `basicprintReady` is what the automatic print waits on:
 * the dialog freezes the page as it stands, and a diagram not yet drawn would
 * print as its source. Labels are set in the system font, as the text is, and at
 * the size given, not Mermaid's Trebuchet at 16 px, so that a diagram's natural
 * width is in proportion to the text around it. No quotes in the font list:
 * Mermaid drops every theme variable when one of them holds one. The `classic`
 * look and the subgraph title margins are what VS Code's preview asks of
 * Mermaid 12, whose own default look adds shadows and rounded corners.
 * Deterministic ids, because the default is the time in milliseconds: two
 * diagrams drawn within the same one share an id, and the second is drawn
 * into the first one's place, its own left empty.
 */
export function mermaidScripts(scriptUrl: string, fontSize: number): string {
	return `<script src="${escapeHtml(scriptUrl)}"></script>
<script>
mermaid.initialize({ startOnLoad: false, deterministicIds: true, theme: 'default', look: 'classic',
	flowchart: { subGraphTitleMargin: { top: 8, bottom: 8 } },
	themeVariables: { fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif', fontSize: '${fontSize}pt' } });
window.basicprintReady = new Promise(resolve => addEventListener('load', resolve))
	.then(() => mermaid.run({ querySelector: '.mermaid' }));
</script>`;
}
