const TITLES: Record<string, string> = {
	note: 'Note',
	tip: 'Tip',
	important: 'Important',
	warning: 'Warning',
	caution: 'Caution',
};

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
		+ `<p class="markdown-alert-title">${TITLES[kind]}</p>\n`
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
