const TITLES: Record<string, string> = {
	note: 'Note',
	tip: 'Tip',
	important: 'Important',
	warning: 'Warning',
	caution: 'Caution',
};

// Drawn here rather than borrowed: VS Code's own icons are a 147 KB font that
// would have to be embedded in every printed page. `currentColor` makes each
// one take the colour its alert title already has, and `em` sizing keeps it
// proportional when the print stylesheet changes the body size.
// The shapes sit in a <g fill="none">, not on the <svg> itself: print
// stylesheets set `fill: currentColor` on the icon, and a CSS rule beats a
// presentation attribute on the same element -- which fills the outlines in
// solid and hides everything drawn inside them. An attribute on the child wins
// over the inherited value, so the group holds.
const ICON_OPEN = '<svg class="markdown-alert-icon" xmlns="http://www.w3.org/2000/svg"'
	// 1.2em, not 1em: the shapes stop short of the viewBox edge, so a box the
	// size of the text drew visibly smaller than GitHub's own icons.
	+ ' width="1.2em" height="1.2em" viewBox="0 0 16 16" aria-hidden="true">'
	+ '<g fill="none" stroke="currentColor" stroke-width="1.3"'
	+ ' stroke-linecap="round" stroke-linejoin="round">';

/** The exclamation mark shared by three of the five shapes. */
const bang = (top: number, dot: number) =>
	`<path d="M8 ${top}v3.1"/><circle cx="8" cy="${dot}" r="0.85" fill="currentColor" stroke="none"/>`;

const SHAPES: Record<string, string> = {
	note: '<circle cx="8" cy="8" r="6.4"/><path d="M8 7.5v3.6"/>'
		+ '<circle cx="8" cy="4.9" r="0.85" fill="currentColor" stroke="none"/>',
	tip: '<path d="M5.6 9.7a3.6 3.6 0 1 1 4.8 0c-.5.5-.8 1-.9 1.6H6.5c-.1-.6-.4-1.1-.9-1.6Z"/>'
		+ '<path d="M6.6 13.2h2.8"/><path d="M7.2 14.7h1.6"/>',
	important: '<path d="M2.6 2.6h10.8a1 1 0 0 1 1 1v6.2a1 1 0 0 1-1 1H7.6l-3 2.8v-2.8H2.6'
		+ 'a1 1 0 0 1-1-1V3.6a1 1 0 0 1 1-1Z"/>' + bang(4.9, 9.2),
	warning: '<path d="M8 2.2 14.6 13.4H1.4L8 2.2Z"/>' + bang(6.4, 11.3),
	caution: '<path d="M5.4 1.6h5.2l3.8 3.8v5.2l-3.8 3.8H5.4l-3.8-3.8V5.4L5.4 1.6Z"/>' + bang(5.2, 10.6),
};

function iconFor(kind: string): string {
	return `${ICON_OPEN}${SHAPES[kind]}</g></svg>`;
}

const CLOSE = '</blockquote>';
const OPEN_TAG = /<blockquote\b[^>]*>/gi;
const MARKER = /^\s*<p\b([^>]*)>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\S\r\n]*(?:<br\s*\/?>)?\r?\n?/i;

/**
 * Rewrites `> [!TIP]` blockquotes into the `.markdown-alert` markup GitHub
 * uses.
 *
 * VS Code's renderer has no alert support of its own: the markup only appears
 * when an installed extension (Markdown All in One, via markdown-it-github-
 * alerts) contributes the plugin. Doing it here keeps printing independent of
 * that, and is a no-op when the plugin already ran — there is no blockquote
 * left to match.
 */
export function transformAlerts(html: string): string {
	let out = '';
	let cursor = 0;

	for (;;) {
		OPEN_TAG.lastIndex = cursor;
		const open = OPEN_TAG.exec(html);
		if (!open) {
			return out + html.slice(cursor);
		}

		const innerStart = open.index + open[0].length;
		const innerEnd = findMatchingClose(html, innerStart);
		if (innerEnd === -1) {
			return out + html.slice(cursor);
		}

		const inner = html.slice(innerStart, innerEnd);
		out += html.slice(cursor, open.index);
		out += asAlert(inner) ?? open[0] + transformAlerts(inner) + CLOSE;
		cursor = innerEnd + CLOSE.length;
	}
}

function asAlert(inner: string): string | undefined {
	const marker = MARKER.exec(inner);
	if (!marker) {
		return undefined;
	}
	const kind = marker[2].toLowerCase();
	const rest = inner.slice(marker[0].length);

	// The marker may be the whole first paragraph, or the first line of one.
	const emptyParagraph = /^\s*<\/p>/.exec(rest);
	const body = emptyParagraph
		? rest.slice(emptyParagraph[0].length)
		: `<p${marker[1]}>${rest}`;

	return `<div class="markdown-alert markdown-alert-${kind}">\n`
		+ `<p class="markdown-alert-title">${iconFor(kind)}${TITLES[kind]}</p>\n`
		+ `${transformAlerts(body)}</div>`;
}

function findMatchingClose(html: string, from: number): number {
	const tags = /<blockquote\b[^>]*>|<\/blockquote\s*>/gi;
	tags.lastIndex = from;
	let depth = 0;
	let match: RegExpExecArray | null;
	while ((match = tags.exec(html)) !== null) {
		if (match[0][1] === '/') {
			if (depth === 0) {
				return match.index;
			}
			depth--;
		} else {
			depth++;
		}
	}
	return -1;
}
