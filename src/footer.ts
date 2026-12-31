import * as child_process from 'child_process';
import * as path from 'path';
import { localeOfRegistry } from './windows';

/**
 * The footer, in the bottom margin of every page: the page number in the
 * middle, or the file on the left and the date and the page number on the
 * right, the middle left free so the file has room. Margin boxes, so it is all
 * CSS, the text in `content` strings; the font and colour are in footer.css.
 */

/** Characters of the file's path a footer keeps: a margin box has no room to wrap. */
const MAX_FILE = 70;

const PAGE = 'counter(page) " / " counter(pages)';

/**
 * The browser's own header, the date and the title, out of the way: with "Headers
 * and footers" on in its dialog, it leaves out the one of the two that has a
 * margin box of the page's in its place, even an empty one (Edge 159). So the
 * footer needs nothing for its own; and with both left out, Edge's dialog does
 * not show the option at all, but with Minimum margins, where it adds nothing
 * (seen by hand on Edge 159, macOS and Windows).
 */
const NO_BROWSER_HEADER = '@top-center { content: ""; }';

/** The `@page` rule for `basicprint.footer`: `pageNumber`, `full` or `none`; of one file's pages, when they have a name. */
export function footerCss(mode: string, file: string, date: string, page?: string): string {
	const rule = page ? `@page ${page}` : '@page';
	if (mode === 'none') {
		return '';
	}
	if (mode === 'full') {
		return `${rule} {\n`
			+ `  ${NO_BROWSER_HEADER}\n`
			+ `  @bottom-left { content: ${cssString(shortenPath(file))}; }\n`
			+ `  @bottom-right { content: ${cssString(`${date}  ·  `)} ${PAGE}; }\n`
			+ '}';
	}
	return `${rule} { ${NO_BROWSER_HEADER} @bottom-center { content: ${PAGE}; } }`;
}

/**
 * Text as a CSS string, quotes, backslashes and line breaks escaped; `<` too,
 * the stylesheet being inline: a `</style>` in a commit's message would end it.
 */
export function cssString(text: string): string {
	return `"${text.replace(/[\\"]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\A ').replace(/</g, '\\3c ')}"`;
}

/** A path cut at the start to `max` characters, at a folder if it can: `…/docs/guida.md`. */
export function shortenPath(file: string, max = MAX_FILE): string {
	if (file.length <= max) {
		return file;
	}
	const tail = file.slice(file.length - (max - 1));
	const slash = tail.search(/[\\/]/);
	return '…' + (slash >= 0 && slash < tail.length - 1 ? tail.slice(slash) : tail);
}

/** The two files of a diff, `old.md ↔ new.md`, each cut if need be so that a footer keeps both names. */
export function bothFiles(old: string, now: string, max = MAX_FILE): string {
	const room = max - ' ↔ '.length;
	const half = Math.floor(room / 2);
	const first = shortenPath(old, Math.max(half, room - now.length));
	return `${first} ↔ ${shortenPath(now, room - first.length)}`;
}

/**
 * A locale tag from macOS's `AppleLocale`: `it_IT`, or `en_US@rg=itzzzz` for
 * English with dates and numbers as in Italy. The region of `rg`, when there is
 * one, is the one dates follow. Undefined when it makes no tag Intl knows.
 */
export function localeOfAppleLocale(value: string): string | undefined {
	const [base, keywords = ''] = value.trim().split('@');
	const parts = base.split('_');
	const region = /(?:^|;)rg=([a-z]{2})/i.exec(keywords)?.[1] ?? (parts.length > 1 ? parts[parts.length - 1] : undefined);
	return knownLocale(region ? `${parts[0]}-${region.toUpperCase()}` : parts[0]);
}

function knownLocale(tag: string): string | undefined {
	try {
		return Intl.DateTimeFormat.supportedLocalesOf(tag).length > 0 ? tag : undefined;
	} catch {
		return undefined;
	}
}

/**
 * Today's date as the system writes it: on a Mac by System Settings > General >
 * Language & Region, on Windows by Settings > Time & language > Language &
 * region > Regional format. Node knows only the language, and would write an
 * Italian date the American way when the language is English.
 */
export async function printDate(): Promise<string> {
	return new Date().toLocaleDateString(await dateLocale());
}

async function dateLocale(): Promise<string | undefined> {
	if (process.platform === 'win32') {
		const reg = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
		const tag = localeOfRegistry(await output(reg, ['query', 'HKCU\\Control Panel\\International', '/v', 'LocaleName']));
		return tag && knownLocale(tag);
	}
	return localeOfAppleLocale(await output('defaults', ['read', '-g', 'AppleLocale']));
}

/** What a command prints, nothing when it fails. */
function output(command: string, args: string[]): Promise<string> {
	return new Promise(resolve => {
		child_process.execFile(command, args, (error, stdout) => resolve(error ? '' : stdout));
	});
}
