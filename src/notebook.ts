import { dataUrl, decodeEntities } from './images';
import { ansiToHtml } from './ansi';
import { escapeHtml } from './html';
import { transformMermaid } from './mermaid';

/**
 * A notebook as VS Code holds it, unsaved edits included, whatever its file
 * format: the ipynb extension has already turned outputs into MIME items,
 * pictures into bytes, streams and errors into types of VS Code's own.
 */
export interface NotebookCell {
	kind: 'markup' | 'code';
	source: string;
	language: string;
	/** The `[3]` beside a cell that has run. */
	executionOrder?: number;
	outputs: NotebookOutput[];
	/** Pictures pasted into a Markdown cell, by name: `{ 'a.png': { 'image/png': base64 } }`. */
	attachments?: Record<string, Record<string, string>>;
}

export interface NotebookOutput {
	items: { mime: string; data: Uint8Array }[];
	/** Per MIME type, as Jupyter writes it: `{ 'image/png': { width: 400 } }`. */
	metadata?: Record<string, unknown>;
}

export interface NotebookRender {
	/** Markdown as the Markdown path renders it. */
	markdown(text: string): Promise<string>;
	/** Code highlighted in a language, one HTML string per line. */
	code(text: string, language: string): Promise<string[]>;
	/** Lines of highlighted code as a block, numbered or not. */
	codeBlock(lines: string[]): string;
}

const STDOUT = 'application/vnd.code.notebook.stdout';
const STDERR = 'application/vnd.code.notebook.stderr';
const ERROR = 'application/vnd.code.notebook.error';
const WIDGET = 'application/vnd.jupyter.widget-view+json';
const IMAGES = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp'];

const NOT_PRINTABLE = '<p class="nb-note">Interactive output, not printable.</p>';

const decoder = new TextDecoder();

/**
 * The cells as a page: Markdown cells as Markdown prints, code cells
 * highlighted in a box with their `[n]` beside it, each output below its cell,
 * or none when `outputs` is false. Markdown cells are not wrapped, so that
 * their headings are siblings and the stylesheet's rules for the first `h1`
 * hold across cells. Counts the Mermaid diagrams, for the page to draw them.
 */
export async function notebookHtml(
	cells: NotebookCell[],
	outputs: boolean,
	render: NotebookRender,
): Promise<{ html: string; diagrams: number }> {
	let diagrams = 0;
	const markdown = async (text: string) => {
		const result = transformMermaid(await render.markdown(text));
		diagrams += result.diagrams;
		return result.html;
	};
	const counted = cells.some(cell => cell.kind === 'code' && cell.executionOrder !== undefined);
	const parts: string[] = [];
	for (const cell of cells) {
		if (cell.kind === 'markup') {
			parts.push(withAttachments(await markdown(cell.source), cell.attachments));
			continue;
		}
		const count = cell.executionOrder !== undefined ? `<div class="nb-count">[${cell.executionOrder}]</div>` : '';
		const code = render.codeBlock(await render.code(cell.source, cell.language));
		const printed = outputs ? (await Promise.all(cell.outputs.map(output => outputHtml(output, markdown)))).filter(html => html !== '') : [];
		const below = printed.length > 0 ? `\n<div class="nb-outputs">\n${printed.join('\n')}\n</div>` : '';
		parts.push(`<div class="nb-cell">${count}<div class="nb-source">${code}</div>${below}</div>`);
	}
	return { html: `<div class="nb${counted ? ' nb-counted' : ''}">\n${parts.join('\n')}\n</div>`, diagrams };
}

/**
 * One output, in the first form of it that paper can carry: a picture before
 * HTML, which may need scripts that do not run here, then Markdown, LaTeX,
 * JSON and text. A widget is interactive whatever text comes with it, and is
 * said to be so; so is an output with nothing static to show.
 */
export async function outputHtml(output: NotebookOutput, markdown: (text: string) => Promise<string>): Promise<string> {
	const item = (mime: string) => output.items.find(i => i.mime === mime);
	const text = (mime: string) => decoder.decode(item(mime)!.data);
	if (item(WIDGET)) {
		return NOT_PRINTABLE;
	}
	if (item(ERROR)) {
		const error = parseError(text(ERROR));
		return `<pre class="nb-text nb-error">${ansiToHtml(error)}</pre>`;
	}
	for (const mime of [STDOUT, STDERR]) {
		if (item(mime)) {
			// A stream that went on writing while the cell ran is one output of many items.
			const body = output.items.filter(i => i.mime === mime).map(i => decoder.decode(i.data)).join('');
			return body === '' ? '' : `<pre class="nb-text${mime === STDERR ? ' nb-stderr' : ''}">${ansiToHtml(body.replace(/\n$/, ''))}</pre>`;
		}
	}
	const image = IMAGES.find(mime => item(mime));
	if (image) {
		return `<div class="nb-image">${imageHtml(image, item(image)!.data, output.metadata?.[image])}</div>`;
	}
	if (item('text/html')) {
		const html = withoutScripts(text('text/html'));
		// A map, a video, a chart in a frame: another page, which the printout does not load.
		if (/<iframe\b/i.test(html)) {
			return NOT_PRINTABLE;
		}
		if (hasContent(html)) {
			return `<div class="nb-html">${html}</div>`;
		}
	}
	if (item('text/markdown')) {
		return `<div class="nb-markdown">${await markdown(text('text/markdown'))}</div>`;
	}
	if (item('text/latex')) {
		const latex = text('text/latex').trim();
		// IPython writes `$…$` or `$$…$$`; an environment on its own is wrapped.
		return `<div class="nb-markdown">${await markdown(latex.startsWith('$') ? latex : `$$\n${latex}\n$$`)}</div>`;
	}
	if (item('application/json')) {
		return `<pre class="nb-text">${escapeHtml(prettyJson(text('application/json')))}</pre>`;
	}
	if (item('text/plain')) {
		return `<pre class="nb-text">${ansiToHtml(text('text/plain'))}</pre>`;
	}
	return output.items.length > 0 ? NOT_PRINTABLE : '';
}

/** VS Code's error item, `{ name, message, stack }`; the stack is Jupyter's traceback, joined. */
function parseError(json: string): string {
	try {
		const error = JSON.parse(json) as { name?: string; message?: string; stack?: string };
		return error.stack || [error.name, error.message].filter(Boolean).join(': ');
	} catch {
		return json;
	}
}

function prettyJson(json: string): string {
	try {
		return JSON.stringify(JSON.parse(json), null, 2);
	} catch {
		return json;
	}
}

/**
 * A picture written into the page. An SVG goes in as an `<img>` too, not
 * inline, so that its styles and ids cannot reach the rest of the page. Jupyter
 * may give the size to show it at, as for a figure drawn at twice the
 * resolution of the screen.
 */
function imageHtml(mime: string, data: Uint8Array, metadata: unknown): string {
	const size = (metadata ?? {}) as { width?: unknown; height?: unknown };
	const attribute = (name: 'width' | 'height') =>
		typeof size[name] === 'number' ? ` ${name}="${Math.round(size[name] as number)}"` : '';
	return `<img src="${dataUrl(mime, data)}" alt=""${attribute('width')}${attribute('height')}>`;
}

/**
 * HTML from an output with its scripts and event handlers taken out: on paper
 * nothing is interactive, and what is left tells whether there is anything to
 * print. Not a sanitiser: what keeps a notebook's code from running is the
 * page's Content-Security-Policy, in html.ts.
 */
export function withoutScripts(html: string): string {
	return html
		.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
		.replace(/<script\b[^>]*\/?>/gi, '')
		.replace(/<[a-z][^>]*>/gi, tag => tag.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ''));
}

/** Whether HTML would show anything once its scripts are gone: text, or a picture or table. */
function hasContent(html: string): boolean {
	return /<(img|svg|table|canvas|video)\b/i.test(html)
		|| html.replace(/<style\b[\s\S]*?<\/style\s*>/gi, '').replace(/<[^>]*>/g, '').trim() !== '';
}

/**
 * A picture pasted into a Markdown cell is kept in the notebook and named in
 * the cell as `attachment:name`, which no browser can fetch.
 */
export function withAttachments(html: string, attachments: NotebookCell['attachments']): string {
	if (!attachments) {
		return html;
	}
	return html.replace(/(<img\b[^>]*?\ssrc=)(["'])attachment:(.*?)\2/gi, (whole, start: string, quote: string, name: string) => {
		const file = attachments[decodeUrl(decodeEntities(name))] ?? attachments[decodeEntities(name)];
		const mime = file && Object.keys(file)[0];
		return mime ? `${start}${quote}data:${mime};base64,${file[mime]}${quote}` : whole;
	});
}

/** A `%` written by hand need not start an escape: the text is then taken as it is. */
function decodeUrl(text: string): string {
	try {
		return decodeURIComponent(text);
	} catch {
		return text;
	}
}
