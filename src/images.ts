/**
 * Pictures written into the page itself, for a document the browser cannot
 * reach: one on a remote machine, read through VS Code. A `<base>` pointing
 * there would leave every relative picture blank.
 */

const TYPES: Record<string, string> = {
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	jpe: 'image/jpeg',
	gif: 'image/gif',
	svg: 'image/svg+xml',
	webp: 'image/webp',
	avif: 'image/avif',
	bmp: 'image/bmp',
	ico: 'image/x-icon',
};

/** The media type of a picture by its extension, undefined for one a browser would not show. */
export function imageType(file: string): string | undefined {
	return TYPES[/\.([a-z0-9]+)$/i.exec(file)?.[1].toLowerCase() ?? ''];
}

/** Bytes as a `data:` URL, without copying them first. */
export function dataUrl(type: string, data: Uint8Array): string {
	return `data:${type};base64,${Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64')}`;
}

/** Whether a `src` is already somewhere the browser can fetch, or nowhere at all. */
export function isReachable(src: string): boolean {
	return src === '' || src.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(src);
}

/**
 * The page with each `<img>` whose `src` `load` can read replaced by a `data:`
 * URL. `load` gets the `src` as written in the Markdown, entities decoded, and
 * returns the data URL, or undefined to leave the picture as it was.
 */
export async function inlineImages(html: string, load: (src: string) => Promise<string | undefined>): Promise<string> {
	const pattern = /(<img\b[^>]*?\ssrc=)(["'])(.*?)\2/gi;
	const sources = new Map<string, string | undefined>();
	for (const match of html.matchAll(pattern)) {
		const src = decodeEntities(match[3]);
		if (!sources.has(src) && !isReachable(src)) {
			sources.set(src, await load(src).catch(() => undefined));
		}
	}
	return html.replace(pattern, (whole, start: string, quote: string, value: string) => {
		const data = sources.get(decodeEntities(value));
		return data ? `${start}${quote}${data}${quote}` : whole;
	});
}

/** The text of an attribute the Markdown renderer wrote. */
export function decodeEntities(text: string): string {
	return text.replace(/&(amp|quot|#39|lt|gt);/g, (_, name: string) =>
		({ amp: '&', quot: '"', '#39': "'", lt: '<', gt: '>' })[name]!);
}
