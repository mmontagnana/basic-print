import { randomBytes } from 'crypto';

export interface PrintDocument {
	title: string;
	/** Absolute directory of the source file, as a percent-encoded file: URL. */
	baseHref: string;
	styles: string[];
	heading?: string;
	body: string;
	autoPrint?: boolean;
	/** Our own scripts, placed after the body, before the automatic print. */
	scripts?: string;
}

export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** The line at the top of a file, its path, or nothing. */
export function headingHtml(heading: string | undefined): string {
	return heading ? `<header class="basicprint-header">${escapeHtml(heading)}</header>\n` : '';
}

/**
 * Follows a link to a heading in the page: the `<base>` would have it open the
 * document's folder instead. The links themselves stay as written, for the PDF,
 * where the browser makes them work.
 */
const ANCHOR_SCRIPT = `<script>
addEventListener('click', event => {
	const href = event.target.closest?.('a[href^="#"]')?.getAttribute('href');
	if (href) {
		event.preventDefault();
		let id = href.slice(1);
		try { id = decodeURIComponent(id); } catch { }
		(document.getElementById(id) ?? document.getElementsByName(id)[0])?.scrollIntoView();
	}
});
</script>`;

/**
 * The page as a file of its own. Only our scripts run in it: a
 * Content-Security-Policy lets through the ones carrying a number made up for
 * this printout, so that a Markdown file or a notebook from anywhere cannot run
 * its own, event handlers and `javascript:` links included, nor load a frame or
 * a plug-in that would. VS Code's preview does the same.
 */
export function buildDocument(doc: PrintDocument): string {
	const nonce = randomBytes(16).toString('base64');
	const trusted = (scripts: string) => scripts.replace(/<script\b/g, `<script nonce="${nonce}"`);
	// The <base> is what makes relative images resolve: the page itself lives in
	// the temp directory, far from the folder its paths are written against.
	// On load, not on parse: the print dialog freezes the page as it stands, and
	// an image that has not arrived yet would be missing from the paper.
	// A page with diagrams sets basicprintReady, and they are drawn after load.
	const autoPrint = doc.autoPrint
		? '\n<script>addEventListener("load", () => Promise.resolve(window.basicprintReady).finally(() => print()));</script>'
		: '';
	const anchors = /<a\b[^>]*\shref=["']?#/i.test(doc.body) ? `\n${ANCHOR_SCRIPT}` : '';
	const scripts = doc.scripts ? `\n${doc.scripts}` : '';
	return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'; frame-src 'none'; object-src 'none'">
<base href="${escapeHtml(doc.baseHref)}">
<title>${escapeHtml(doc.title)}</title>
${doc.styles.map(css => `<style>\n${css}\n</style>`).join('\n')}
</head>
<body>
${headingHtml(doc.heading)}${doc.body}${trusted(anchors + scripts + autoPrint)}
</body>
</html>
`;
}
