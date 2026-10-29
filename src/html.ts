export interface PrintDocument {
	title: string;
	/** Absolute directory of the source file, as a percent-encoded file: URL. */
	baseHref: string;
	styles: string[];
	heading?: string;
	body: string;
	autoPrint?: boolean;
	/** Markup placed after the body, before the automatic print. */
	scripts?: string;
}

export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

export function buildDocument(doc: PrintDocument): string {
	// The <base> is what makes relative images resolve: the page itself lives in
	// the temp directory, far from the folder its paths are written against.
	const heading = doc.heading
		? `<header class="basicprint-header">${escapeHtml(doc.heading)}</header>\n`
		: '';
	// On load, not on parse: the print dialog freezes the page as it stands, and
	// an image that has not arrived yet would be missing from the paper.
	// A page with diagrams sets basicprintReady, and they are drawn after load.
	const autoPrint = doc.autoPrint
		? '\n<script>addEventListener("load", () => Promise.resolve(window.basicprintReady).finally(() => print()));</script>'
		: '';
	const scripts = doc.scripts ? `\n${doc.scripts}` : '';
	return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<base href="${escapeHtml(doc.baseHref)}">
<title>${escapeHtml(doc.title)}</title>
${doc.styles.map(css => `<style>\n${css}\n</style>`).join('\n')}
</head>
<body>
${heading}${doc.body}${scripts}${autoPrint}
</body>
</html>
`;
}
