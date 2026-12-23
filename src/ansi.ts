import { escapeHtml } from './html';

/**
 * The sixteen colours of VS Code's terminal on a light theme, the defaults
 * notebook outputs are coloured with on screen. Read from VS Code 1.151's
 * workbench bundle (`terminal.ansiBlack` … `terminal.ansiBrightWhite`).
 */
const PALETTE = [
	'#000000', '#cd3131', '#107c10', '#949800', '#0451a5', '#bc05bc', '#0598bc', '#555555',
	'#666666', '#f14c4c', '#14ce14', '#b5ba00', '#3b8eea', '#d670d6', '#29b8db', '#a5a5a5',
];

interface Style {
	fg?: string;
	bg?: string;
	bold?: boolean;
	dim?: boolean;
	italic?: boolean;
	underline?: boolean;
}

/** Colour n of the 256: the sixteen, then a 6×6×6 cube, then 24 greys. */
function color256(n: number): string | undefined {
	if (n < 16) {
		return PALETTE[n];
	}
	if (n < 232) {
		const level = (v: number) => (v === 0 ? 0 : 55 + v * 40);
		const i = n - 16;
		return rgb(level(Math.floor(i / 36)), level(Math.floor(i / 6) % 6), level(i % 6));
	}
	if (n < 256) {
		const grey = 8 + (n - 232) * 10;
		return rgb(grey, grey, grey);
	}
	return undefined;
}

function rgb(r: number, g: number, b: number): string {
	return `#${[r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

/** The style after one SGR sequence, `ESC [ … m`. */
function applySgr(style: Style, params: number[]): Style {
	const next = { ...style };
	for (let i = 0; i < params.length; i++) {
		const p = params[i];
		if (p === 0) {
			for (const key of Object.keys(next) as (keyof Style)[]) {
				delete next[key];
			}
		} else if (p === 1) {
			next.bold = true;
		} else if (p === 2) {
			next.dim = true;
		} else if (p === 3) {
			next.italic = true;
		} else if (p === 4) {
			next.underline = true;
		} else if (p === 22) {
			delete next.bold;
			delete next.dim;
		} else if (p === 23) {
			delete next.italic;
		} else if (p === 24) {
			delete next.underline;
		} else if (p >= 30 && p <= 37) {
			next.fg = PALETTE[p - 30];
		} else if (p >= 90 && p <= 97) {
			next.fg = PALETTE[p - 90 + 8];
		} else if (p === 39) {
			delete next.fg;
		} else if (p >= 40 && p <= 47) {
			next.bg = PALETTE[p - 40];
		} else if (p >= 100 && p <= 107) {
			next.bg = PALETTE[p - 100 + 8];
		} else if (p === 49) {
			delete next.bg;
		} else if (p === 38 || p === 48) {
			// 38;5;n and 38;2;r;g;b, and the same with 48 for the background.
			let color: string | undefined;
			if (params[i + 1] === 5) {
				color = color256(params[i + 2]);
				i += 2;
			} else if (params[i + 1] === 2) {
				color = rgb(params[i + 2], params[i + 3], params[i + 4]);
				i += 4;
			}
			if (color) {
				next[p === 38 ? 'fg' : 'bg'] = color;
			}
		}
	}
	return next;
}

/**
 * A background two thirds of the way to white. A terminal's are strong, made
 * for light text as much as dark: IPython marks the failing call in yellow,
 * #949800 on a light theme, and the dark grey on it is barely legible on paper.
 */
function paler(color: string): string {
	const channel = (i: number) => parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16);
	const mix = (v: number) => Math.round(v + (255 - v) * (2 / 3));
	return rgb(mix(channel(0)), mix(channel(1)), mix(channel(2)));
}

function css(style: Style): string {
	const rules: string[] = [];
	if (style.fg) {
		rules.push(`color: ${style.fg}`);
	}
	if (style.bg) {
		rules.push(`background: ${paler(style.bg)}`);
	}
	if (style.bold) {
		rules.push('font-weight: bold');
	}
	if (style.dim) {
		rules.push('opacity: 0.7');
	}
	if (style.italic) {
		rules.push('font-style: italic');
	}
	if (style.underline) {
		rules.push('text-decoration: underline');
	}
	return rules.join('; ');
}

/** A character on a line of the terminal, and the inline CSS it was written with. */
interface Cell {
	char: string;
	css: string;
}

/**
 * A line as a terminal leaves it. A carriage return sends the cursor back to
 * the start, and what follows writes over what was there, colours included, as
 * a progress bar redraws itself; "erase line" clears the line, or its part
 * before or after the cursor. A last carriage return with nothing after it
 * changes nothing.
 */
class Line {
	private cells: Cell[] = [];
	private cursor = 0;

	write(text: string, css: string): void {
		for (const char of text) {
			if (char === '\r') {
				this.cursor = 0;
				continue;
			}
			while (this.cells.length < this.cursor) {
				this.cells.push({ char: ' ', css: '' });
			}
			this.cells[this.cursor++] = { char, css };
		}
	}

	/** `ESC [ n K`: 0 from the cursor on, 1 up to the cursor, 2 the whole line. */
	erase(mode: number): void {
		if (mode === 0) {
			this.cells.length = Math.min(this.cells.length, this.cursor);
		} else if (mode === 1) {
			for (let i = 0; i <= this.cursor && i < this.cells.length; i++) {
				this.cells[i] = { char: ' ', css: '' };
			}
		} else if (mode === 2) {
			this.cells = [];
		}
	}

	/** The line, handed over in stretches of one style. */
	flush(emit: (text: string, css: string) => void): void {
		for (let i = 0; i < this.cells.length;) {
			const { css } = this.cells[i];
			let text = '';
			for (; i < this.cells.length && this.cells[i].css === css; i++) {
				text += this.cells[i].char;
			}
			emit(text, css);
		}
	}
}

// A colour or weight, "erase line", any other CSI or OSC sequence, a line break.
const SEQUENCE = /\x1b\[([0-9;]*)m|\x1b\[([0-2]?)K|\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-_]|\n/g;

/**
 * Terminal output as HTML: text escaped, its colours and weights as spans
 * with inline styles. Carriage returns and "erase line" act on the line as
 * they would on screen; other escape sequences — cursor moves, titles — are
 * dropped.
 */
export function ansiToHtml(text: string): string {
	const source = text.replace(/\r+\n/g, '\n');
	let html = '';
	let open = '';
	const emit = (chunk: string, rules: string) => {
		if (rules !== open) {
			html += `${open ? '</span>' : ''}${rules ? `<span style="${rules}">` : ''}`;
			open = rules;
		}
		html += escapeHtml(chunk);
	};
	let style: Style = {};
	let rules = '';
	let line = new Line();
	let last = 0;
	for (const match of source.matchAll(SEQUENCE)) {
		line.write(source.slice(last, match.index), rules);
		last = match.index + match[0].length;
		if (match[0] === '\n') {
			line.flush(emit);
			line = new Line();
			emit('\n', rules);
		} else if (match[1] !== undefined) {
			style = applySgr(style, match[1] === '' ? [0] : match[1].split(';').map(p => (p === '' ? 0 : Number(p))));
			rules = css(style);
		} else if (match[2] !== undefined) {
			line.erase(Number(match[2] || 0));
		}
	}
	line.write(source.slice(last), rules);
	line.flush(emit);
	return open ? `${html}</span>` : html;
}
