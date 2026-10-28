import { escapeHtml } from './html';

/** Separators tried when the file does not say which one it uses. */
const CANDIDATES = [',', ';', '\t', '|'];

/** Records read to guess the separator: enough to see a pattern, cheap on a large file. */
const SNIFF_RECORDS = 50;

/**
 * Whether a document is delimited text, and if so what is known of its
 * separator: a fixed one, or `undefined` to have it guessed from the content.
 *
 * The extension decides, and so does a languageId contributed by a CSV
 * extension (Rainbow CSV names them `csv`, `tsv`, `csv (semicolon)`, ...).
 * Content alone never does: a text file full of commas is not a table.
 */
export function csvKind(fileName: string, languageId: string): { delimiter?: string } | undefined {
	const extension = /\.([^./\\]+)$/.exec(fileName)?.[1].toLowerCase();
	if (extension === 'tsv' || extension === 'tab' || languageId === 'tsv') {
		return { delimiter: '\t' };
	}
	if (extension === 'psv' || languageId === 'csv (pipe)') {
		return { delimiter: '|' };
	}
	if (languageId === 'csv (semicolon)') {
		return { delimiter: ';' };
	}
	if (extension === 'csv' || languageId === 'csv') {
		return {};
	}
	return undefined;
}

/**
 * Splits delimited text into records, RFC 4180 style: a field in double
 * quotes may hold the separator, line breaks and `""` for a quote. Fields out
 * of quotes are taken as they are, spaces included.
 */
export function parseCsv(text: string, delimiter: string, maxRecords = Infinity): string[][] {
	const records: string[][] = [];
	let record: string[] = [];
	let field = '';
	let quoted = false;
	let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;   // Excel's UTF-8 BOM

	const endRecord = () => {
		record.push(field);
		records.push(record);
		record = [];
		field = '';
	};

	while (i < text.length && records.length < maxRecords) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') {
				field += '"';
				i += 2;
				continue;
			}
			if (c === '"') {
				quoted = false;
			} else {
				field += c;
			}
			i++;
		} else if (c === '"' && field === '') {
			quoted = true;
			i++;
		} else if (c === delimiter) {
			record.push(field);
			field = '';
			i++;
		} else if (c === '\r' || c === '\n') {
			endRecord();
			i += c === '\r' && text[i + 1] === '\n' ? 2 : 1;
		} else {
			field += c;
			i++;
		}
	}
	// The last line need not end with a line break; a final empty line is not a record.
	if (records.length < maxRecords && (field !== '' || record.length > 0)) {
		endRecord();
	}
	return records;
}

/**
 * Guesses the separator from the first records. The right one splits every
 * line into the same number of fields, more than one; a wrong one splits them
 * unevenly, or not at all. Ties go to the field count, then to list order.
 */
export function sniffDelimiter(text: string): string {
	let best = { delimiter: ',', share: 0, width: 1 };
	for (const delimiter of CANDIDATES) {
		const records = parseCsv(text, delimiter, SNIFF_RECORDS).filter(r => r.length > 1 || r[0] !== '');
		if (records.length === 0) {
			continue;
		}
		// The most common field count, and the share of records that have it.
		const counts = new Map<number, number>();
		for (const r of records) {
			counts.set(r.length, (counts.get(r.length) ?? 0) + 1);
		}
		let width = 1;
		let hits = 0;
		for (const [count, seen] of counts) {
			if (seen > hits || (seen === hits && count > width)) {
				width = count;
				hits = seen;
			}
		}
		const share = hits / records.length;
		if (width > 1 && (share > best.share || (share === best.share && width > best.width))) {
			best = { delimiter, share, width };
		}
	}
	return best.delimiter;
}

// 12  -3.5  1,234.56  1.234,56  1'000  12%  6.02e23 -- not 2024-01-31, not 01/02.
const NUMBER = /^[-+]?(?:\d{1,3}(?:[.,' ]\d{3})+|\d+)(?:[.,]\d+)?(?:[eE][-+]?\d+)?\s?%?$/;

/**
 * Digits that are a code, not a quantity: a leading zero no quantity is
 * written with (a Rome CAP, 00195; a prefix, 06), or a whole column of
 * integers of one length, four digits or more (CAPs, years, staff numbers).
 * The text prints as it is either way; this only decides the alignment.
 */
function isCodeColumn(cells: string[]): boolean {
	if (cells.some(cell => /^0\d/.test(cell))) {
		return true;
	}
	const length = cells[0].length;
	return length >= 4 && cells.every(cell => /^\d+$/.test(cell) && cell.length === length);
}

/**
 * Whether the first record is a header rather than the first row of data.
 * Each column votes, comparing its first cell with the cells below it:
 * - below, numbers only: a word on top says header, a number says data;
 * - below, all one length (codes, dates): a different length says header;
 * - otherwise, a first cell found again below (a category, a status) says data.
 * In doubt, a header: it is what most files start with.
 */
export function hasHeader(records: string[][]): boolean {
	const [first, ...rest] = records.slice(0, SNIFF_RECORDS + 1);
	if (!first || rest.length === 0) {
		return true;
	}
	let votes = 0;
	first.forEach((top, c) => {
		top = top.trim();
		const cells = rest.map(r => (r[c] ?? '').trim()).filter(cell => cell !== '');
		if (top === '' || cells.length === 0) {
			return;
		}
		if (cells.every(cell => NUMBER.test(cell))) {
			votes += NUMBER.test(top) ? -1 : 1;
		} else if (cells.every(cell => cell.length === cells[0].length)) {
			votes += top.length === cells[0].length ? -1 : 1;
		} else if (cells.includes(top)) {
			votes -= 1;
		}
	});
	return votes >= 0;
}

/** Characters past which a column is assumed to wrap rather than widen the page. */
const WIDE_CELL = 20;

/** A run with nowhere to wrap, such as a URL, long enough to need breaking inside. */
const LONG_WORD = /[^\s-]{30}/;

/** Estimated characters across a portrait A4 page at the table's size. */
const PORTRAIT_WIDTH = 100;

export interface CsvTable {
	html: string;
	columns: number;
	/** Too wide for portrait paper, by a rough count of characters. */
	landscape: boolean;
}

/**
 * Renders records as a table, under a header if there is one. Rows short of
 * fields are padded so the columns line up. A column whose cells are all
 * numbers is set right-aligned, so the digits stack; a column of codes is not. A cell holding a word
 * too long to wrap is marked, so that only it is broken mid-word.
 */
export function csvTable(header: string[] | undefined, rows: string[][]): CsvTable {
	// A loop, not Math.max(...): spreading a long file's rows overflows the stack.
	let columns = header?.length ?? 0;
	for (const r of rows) {
		columns = Math.max(columns, r.length);
	}
	const numeric: boolean[] = [];
	let width = 0;
	for (let c = 0; c < columns; c++) {
		const cells = rows.map(r => (r[c] ?? '').trim()).filter(cell => cell !== '');
		numeric.push(cells.length > 0 && cells.every(cell => NUMBER.test(cell)) && !isCodeColumn(cells));
		const longest = cells.reduce((most, cell) => Math.max(most, cell.length), (header?.[c] ?? '').length);
		width += Math.min(longest, WIDE_CELL) + 2;      // + the cell's padding
	}

	const cell = (tag: string, text = '', c: number) => {
		const classes = [numeric[c] ? 'num' : '', LONG_WORD.test(text) ? 'long' : ''].filter(Boolean);
		const attribute = classes.length > 0 ? ` class="${classes.join(' ')}"` : '';
		return `<${tag}${attribute}>${escapeHtml(text)}</${tag}>`;
	};
	const row = (tag: string, record: string[]) =>
		`<tr>${Array.from({ length: columns }, (_, c) => cell(tag, record[c], c)).join('')}</tr>`;

	const html = '<table class="basicprint-csv">\n'
		+ (header ? `<thead>${row('th', header)}</thead>\n` : '')
		+ `<tbody>\n${rows.map(r => row('td', r)).join('\n')}\n</tbody>\n</table>`;
	return { html, columns, landscape: width > PORTRAIT_WIDTH };
}
