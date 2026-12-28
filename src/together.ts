/**
 * Several files as one printout: each in a section of its own, on pages named
 * after it, so that a wide table turns its own paper only and the footer names
 * the file it is under, while the page numbers run on. What a file printed
 * alone can leave to the page (its folder in the `<base>`, its headings' ids)
 * is written into its section here.
 */

import { headingHtml } from './html';
import { PRINTS_LARGER_TURNED } from './image';
import { isReachable } from './images';

/** A file ready to print, alone or with others. */
export interface PrintPart {
	/** The file's name. */
	title: string;
	/** Its folder, as in `PrintDocument`. */
	baseHref: string;
	/** Its path as the footer prints it. */
	file: string;
	heading?: string;
	body: string;
	/** Its kind's own stylesheets, over the page's. */
	styles: string[];
	/** Custom properties: sizes, the tab's width. */
	variables: Record<string, string>;
	/** Whether the body is Markdown, or has some, with the ids, paths and raw HTML of its author. */
	markdown: boolean;
	landscape?: boolean;
	diagrams?: boolean;
	picture?: boolean;
}

/** The size of the text, the page's: one for the whole printout, headings with the path included. */
export const TEXT_SIZE = '--md-size-base';

/** The name of a file's pages, for `@page` rules: its place in the printout, from 0. */
export function pageName(index: number): string {
	return `basicprint-${index + 1}`;
}

/** The files' sections, one after the other. */
export function togetherBody(parts: PrintPart[]): string {
	const ids = new Set<string>();
	return parts.map((part, i) => {
		const page = pageName(i);
		const variables = Object.entries(part.variables).filter(([name]) => name !== TEXT_SIZE);
		const style = [['page', page], ...variables].map(([name, value]) => `${name}: ${value}`).join('; ');
		const body = part.markdown
			? uniqueIds(absoluteUrls(closeOpenTags(part.body), part.baseHref), page, ids)
			: part.body;
		return `<section class="basicprint-file" data-page="${page}"${part.landscape ? ' data-landscape' : ''} style="${style}">\n${headingHtml(part.heading)}${body}\n</section>`;
	}).join('\n');
}

/**
 * Files that print landscape, a wide CSV table or a picture, among portrait
 * ones: the paper stays portrait and what is on it is turned, its top to the
 * left. A landscape page would come out right in the PDF and on paper, but the
 * print dialog's preview gives every page the shape of the first, and shows it
 * squeezed (Edge 159). A picture is turned by itself (`files.css`), the path
 * and the footer staying upright; a table runs over many pages, so its pages
 * are turned whole. With Landscape chosen in the dialog no page needs turning.
 * When every file is landscape, so is the paper.
 */
export const TURN_SCRIPT = `<script>
window.basicprintReady = Promise.all([window.basicprintReady, new Promise(resolve => addEventListener('load', resolve))]).then(() => {
	${PRINTS_LARGER_TURNED}
	const files = [...document.querySelectorAll('.basicprint-file')];
	const picture = file => file.querySelector(':scope > figure.basicprint-image');
	const landscape = files.filter(file => 'landscape' in file.dataset || picture(file) && printsLargerTurned(picture(file).querySelector('img')));
	const rules = landscape.length === files.length ? ['@page { size: landscape; }']
		: landscape.filter(file => !picture(file)).map(({ dataset: { page } }) => '@page ' + page + ' { size: landscape; } '
			+ '@media (orientation: portrait) { @page ' + page + ' { page-orientation: rotate-left; } }');
	if (landscape.length < files.length) {
		landscape.forEach(file => picture(file)?.classList.add('basicprint-turned'));
	}
	document.head.insertAdjacentHTML('beforeend', '<style>' + rules.join('\\n') + '</style>');
});
</script>`;

/**
 * The width each file needs at least, for `files.css` to scale down the ones
 * wider than their page. Edge does it by itself for a file printed alone, down
 * to two thirds (Edge 159), but it scales the whole printout: a CSV of forty
 * columns would shrink every other file. After formulas and diagrams, which
 * are fitted on their own.
 */
export const FILES_SCRIPT = `<script>
window.basicprintReady = Promise.all([window.basicprintReady, new Promise(resolve => addEventListener('load', resolve))]).then(() => {
	for (const file of document.querySelectorAll('.basicprint-file')) {
		file.style.width = '0';
		const width = file.scrollWidth;
		file.style.width = '';
		file.style.setProperty('--basicprint-needs', width + 'px');
	}
});
</script>`;

/** The printout's name, the browser tab's and the PDF's: `a.md and 2 more`. */
export function togetherTitle(parts: PrintPart[]): string {
	return parts.length > 1 ? `${parts[0].title} and ${parts.length - 1} more` : parts[0].title;
}

// Attribute values are matched as units, so that a `>` inside one does not end the tag.
const TAG = /<[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^>"'])*>/gi;
const ATTRIBUTE = /(\s)([^\s=>"'/]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/g;

/** Rewrites attribute values, as written, entities and all; undefined leaves one alone. */
function mapAttributes(html: string, map: (name: string, value: string) => string | undefined): string {
	return html.replace(TAG, tag => tag.replace(ATTRIBUTE,
		(whole, space: string, name: string, equals: string, double?: string, single?: string, bare?: string) => {
			const value = map(name.toLowerCase(), double ?? single ?? bare ?? '');
			const quote = single !== undefined ? "'" : '"';
			return value === undefined ? whole : `${space}${name}${equals}${quote}${value}${quote}`;
		}));
}

/** Relative pictures and links, from the file's own folder: a page has one `<base>`, the files may have many. */
export function absoluteUrls(html: string, baseHref: string): string {
	const absolute = (url: string) => {
		if (isReachable(url.trim())) {
			return undefined;
		}
		try {
			return new URL(url, baseHref).href;
		} catch {
			return undefined;
		}
	};
	return mapAttributes(html, (name, value) => {
		if (name === 'src' || name === 'href' || name === 'xlink:href' || name === 'poster') {
			return absolute(value);
		}
		if (name === 'srcset' && !value.includes('data:')) {
			return value.replace(/(^\s*|,\s+)([^\s,]+)/g, (_, before: string, url: string) => before + (absolute(url) ?? url));
		}
		return undefined;
	});
}

/**
 * Two files may both have a `## Setup`, and a link to it must find its own:
 * an id an earlier file has already used is renamed, with what refers to it in
 * this one. `taken` collects the ids from file to file.
 */
export function uniqueIds(html: string, prefix: string, taken: Set<string>): string {
	const own = new Set<string>();
	mapAttributes(html, (name, value) => {
		if (name === 'id' || name === 'name') {
			own.add(value);
		}
		return undefined;
	});
	const renamed = new Set([...own].filter(id => taken.has(id)));
	own.forEach(id => taken.add(id));
	if (renamed.size === 0) {
		return html;
	}
	const rename = (id: string) => renamed.has(id) ? `${prefix}-${id}` : id;
	return mapAttributes(html, (name, value) => {
		switch (name) {
			case 'id':
			case 'name':
			case 'for':
				return rename(value);
			case 'aria-labelledby':
			case 'aria-describedby':
				return value.split(/\s+/).map(rename).join(' ');
			case 'href':
			case 'xlink:href': {
				const id = value.startsWith('#') ? decode(value.slice(1)) : '';
				return renamed.has(id) ? `#${encodeURIComponent(rename(id))}` : undefined;
			}
			default:
				return value.includes('url(#') ? value.replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${rename(id)})`) : undefined;
		}
	});
}

function decode(text: string): string {
	try {
		return decodeURIComponent(text);
	} catch {
		return text;
	}
}

// What the end of a section does not close: elements whose content is text to
// the browser, a table, and those whose style it carries on past the end of
// their parent, as `<b>`.
const CARRIED_ON = ['style', 'script', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'svg', 'table',
	'a', 'b', 'big', 'code', 'em', 'font', 'i', 'nobr', 's', 'small', 'strike', 'strong', 'tt', 'u'];
const CARRIED_ON_TAG = new RegExp(`<(/?)(${CARRIED_ON.join('|')})(?=[\\s/>])`, 'gi');

/**
 * Closes what raw HTML in a Markdown file leaves open. Alone, that spoils the
 * file's own end; with others after it, a comment never closed would leave
 * them all out of the printout.
 */
export function closeOpenTags(html: string): string {
	const open = new Map<string, number>();
	const withoutComments = html.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
	for (const [, slash, tag] of withoutComments.matchAll(CARRIED_ON_TAG)) {
		const name = tag.toLowerCase();
		open.set(name, Math.max(0, (open.get(name) ?? 0) + (slash ? -1 : 1)));
	}
	const comment = html.lastIndexOf('<!--') > html.lastIndexOf('-->') ? '-->' : '';
	return html + comment + CARRIED_ON.map(name => `</${name}>`.repeat(open.get(name) ?? 0)).join('');
}
