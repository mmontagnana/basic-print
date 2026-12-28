import * as child_process from 'child_process';

/**
 * The footer, in the bottom margin of every page: the page number in the
 * middle, or the file on the left and the date and the page number on the
 * right, the middle left free so the file has room. Margin boxes, so it is all
 * CSS, the text in `content` strings; the font and colour are in footer.css.
 */

/** Characters of the file's path a footer keeps: a margin box has no room to wrap. */
const MAX_FILE = 70;

const PAGE = 'counter(page) " / " counter(pages)';

/** The `@page` rule for `basicprint.footer`: `pageNumber`, `full` or `none`; of one file's pages, when they have a name. */
export function footerCss(mode: string, file: string, date: string, page?: string): string {
	const rule = page ? `@page ${page}` : '@page';
	if (mode === 'none') {
		return '';
	}
	if (mode === 'full') {
		return `${rule} {\n`
			+ `  @bottom-left { content: ${cssString(shortenPath(file))}; }\n`
			+ `  @bottom-right { content: ${cssString(`${date}  ·  `)} ${PAGE}; }\n`
			+ '}';
	}
	return `${rule} { @bottom-center { content: ${PAGE}; } }`;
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
	const slash = tail.indexOf('/');
	return '…' + (slash >= 0 && slash < tail.length - 1 ? tail.slice(slash) : tail);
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
	const tag = region ? `${parts[0]}-${region.toUpperCase()}` : parts[0];
	try {
		return Intl.DateTimeFormat.supportedLocalesOf(tag).length > 0 ? tag : undefined;
	} catch {
		return undefined;
	}
}

/**
 * Today's date as the Mac writes it, in System Settings > General > Language &
 * Region. Node knows only the language, and would write an Italian date the
 * American way when the language is English.
 */
export function printDate(): Promise<string> {
	return new Promise(resolve => {
		child_process.execFile('defaults', ['read', '-g', 'AppleLocale'], (error, stdout) => {
			resolve(new Date().toLocaleDateString(error ? undefined : localeOfAppleLocale(stdout)));
		});
	});
}
