/**
 * A folder's files in the order the Explorer shows them. It passes a command
 * the folder and not what is in it, so the order is made again here, from the
 * same settings and by the same rules as VS Code's own `FileSorter` and
 * `comparers.ts` (1.151), `reverse` included. Files nested under others by
 * `explorer.fileNesting` are taken as if they were not.
 */

export interface ExplorerFile {
	name: string;
	/** The time of the last change, for `modified` only. */
	mtime?: number;
}

export interface ExplorerOrder {
	/** `explorer.sortOrder`: only `type` and `modified` matter among files. */
	sortOrder: string;
	/** `explorer.sortOrderLexicographicOptions`: `default`, `upper`, `lower` or `unicode`. */
	lexicographic: string;
	/** `explorer.sortOrderReverse`. */
	reverse: boolean;
}

type Compare = (a: string, b: string) => number;

const collator = new Intl.Collator(undefined, { numeric: true });
const caseInsensitive = new Intl.Collator(undefined, { numeric: true, sensitivity: 'accent' });

export function inExplorerOrder<T extends ExplorerFile>(files: T[], { sortOrder, lexicographic, reverse }: ExplorerOrder): T[] {
	const names = compareNames(lexicographic);
	const compare = (a: T, b: T): number => {
		if (sortOrder === 'type') {
			return compareExtensions(lexicographic)(a.name, b.name) || names(a.name, b.name);
		}
		// The latest first.
		return (sortOrder === 'modified' ? (b.mtime ?? 0) - (a.mtime ?? 0) : 0) || names(a.name, b.name);
	};
	return [...files].sort((a, b) => reverse ? compare(b, a) : compare(a, b));
}

function compareNames(lexicographic: string): Compare {
	switch (lexicographic) {
		case 'upper':
			return (a, b) => capitalsFirst(a, b) || natural(collator)(a, b);
		case 'lower':
			return (a, b) => capitalsFirst(b, a) || natural(collator)(a, b);
		case 'unicode':
			return unicode;
		default:
			return natural(collator);
	}
}

function compareExtensions(lexicographic: string): Compare {
	return lexicographic === 'unicode'
		? (a, b) => unicode(extension(a).toLowerCase(), extension(b).toLowerCase())
		: (a, b) => natural(caseInsensitive)(extension(a), extension(b));
}

/** `2` before `10`; `1` before `01`, which count as the same number. */
function natural({ compare }: Intl.Collator): Compare {
	return (a, b) => compare(a, b) || a.length - b.length;
}

function unicode(a: string, b: string): number {
	return a === b ? 0 : a < b ? -1 : 1;
}

/** Between a capital and a small letter only: a name starting with neither, `1.md`, is not moved. */
function capitalsFirst(a: string, b: string): number {
	return isUpper(a) && isLower(b) ? -1 : isLower(a) && isUpper(b) ? 1 : 0;
}

function isUpper(name: string): boolean {
	return name.charAt(0).toLocaleLowerCase() !== name.charAt(0);
}

function isLower(name: string): boolean {
	return name.charAt(0).toLocaleUpperCase() !== name.charAt(0);
}

/** Without the dot; a name that starts with one, `.gitignore`, has none. */
function extension(name: string): string {
	return /^[^.].*?\.([^.]*)$/.exec(name)?.[1] ?? '';
}
