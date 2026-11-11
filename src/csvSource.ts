import { escapeHtml } from './html';

/**
 * Delimited text as HTML, every field in the colour of its column, as Rainbow
 * CSV shows it: `rainbow1` to `rainbow10`, round again from the eleventh. Not
 * a character of the text is changed. A field carries the separator after it,
 * as in Rainbow CSV's grammar. Quotes are read as RFC 4180 has them, a quoted
 * field running across lines in its own colour: Rainbow CSV's grammar goes line
 * by line and loses count there, but the file means one field. A field is
 * quoted when it opens with a quote, spaces before it allowed, as Rainbow CSV
 * allows them.
 */
export function rainbowCsv(text: string, delimiter: string): string {
	let html = '';
	let column = 0;
	let start = 0;
	let quoted = false;
	let atFieldStart = true;

	const field = (end: number) => {
		if (end > start) {
			html += `<span class="rainbow${(column % 10) + 1}">${escapeHtml(text.slice(start, end))}</span>`;
		}
		start = end;
	};

	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					i++;
				} else {
					quoted = false;
				}
			}
		} else if (c === '"' && atFieldStart) {
			quoted = true;
			atFieldStart = false;
		} else if (c === delimiter) {
			field(i + 1);
			column++;
			atFieldStart = true;
		} else if (c === '\n' || c === '\r') {
			field(i);
			const end = c === '\r' && text[i + 1] === '\n' ? i + 2 : i + 1;
			html += text.slice(i, end);
			i = end - 1;
			start = end;
			column = 0;
			atFieldStart = true;
		} else if (c !== ' ') {
			atFieldStart = false;
		}
	}
	field(text.length);
	return html;
}
