import * as path from 'path';

/** The parts of a VS Code colour theme that printing uses. */
export interface ColorTheme {
	/** Workbench colours: `editorWidget.background` and the like. */
	colors: Record<string, string>;
	/** TextMate rules: a scope selector and the colour it gets. */
	tokenColors: TokenRule[];
}

interface TokenRule {
	scope?: string | string[];
	settings?: { foreground?: string; fontStyle?: string };
}

/**
 * Reads a theme file, following `include` down to the theme it builds on: the
 * built-in Light Modern is three files deep. What a file sets wins over what it
 * includes. `tokenColors` may itself name a JSON file; a `.tmTheme` (plist) is
 * left out, and the code then prints with the colours that could be read.
 */
export function loadTheme(file: string, read: (file: string) => string): ColorTheme {
	const json = parseJsonc(read(file));
	const base: ColorTheme = typeof json.include === 'string'
		? loadTheme(path.join(path.dirname(file), json.include), read)
		: { colors: {}, tokenColors: [] };
	let rules: TokenRule[] = [];
	if (Array.isArray(json.tokenColors)) {
		rules = json.tokenColors;
	} else if (typeof json.tokenColors === 'string' && json.tokenColors.endsWith('.json')) {
		const own = parseJsonc(read(path.join(path.dirname(file), json.tokenColors)));
		rules = Array.isArray(own.tokenColors) ? own.tokenColors : Array.isArray(own) ? own : [];
	}
	return {
		colors: { ...base.colors, ...(json.colors ?? {}) },
		tokenColors: [...base.tokenColors, ...rules],
	};
}

/**
 * Theme files are JSON with comments and trailing commas, as VS Code allows.
 * Both are dropped outside strings only: a colour never holds `//`, but a URL
 * in a description may.
 */
export function parseJsonc(text: string): any {
	let out = '';
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (c === '"') {
			const start = i;
			for (i++; i < text.length && text[i] !== '"'; i++) {
				if (text[i] === '\\') { i++; }
			}
			out += text.slice(start, i + 1);
		} else if (c === '/' && text[i + 1] === '/') {
			while (i < text.length && text[i] !== '\n') { i++; }
			out += '\n';
		} else if (c === '/' && text[i + 1] === '*') {
			i = text.indexOf('*/', i + 2);
			if (i < 0) { break; }
			i++;
		} else if (c === ',' && /[}\]]/.test(nextSignificant(text, i + 1))) {
			// A trailing comma: the next thing that counts closes the object or array.
		} else {
			out += c;
		}
	}
	return JSON.parse(out);
}

/** The first character from `i` on that is neither blank nor in a comment. */
function nextSignificant(text: string, i: number): string {
	while (i < text.length) {
		if (/\s/.test(text[i])) {
			i++;
		} else if (text.startsWith('//', i)) {
			const end = text.indexOf('\n', i);
			i = end < 0 ? text.length : end;
		} else if (text.startsWith('/*', i)) {
			const end = text.indexOf('*/', i + 2);
			i = end < 0 ? text.length : end + 2;
		} else {
			return text[i];
		}
	}
	return '';
}

/**
 * The colour a theme gives a scope, by TextMate's rule: the selector matching
 * more of the scope wins, a later rule over an earlier one at equal length.
 * Selectors with a space match a scope inside another, which a lone
 * highlight.js class cannot express, so they are passed over.
 */
export function colorOfScope(theme: ColorTheme, scope: string): string | undefined {
	return settingOfScope(theme, scope, 'foreground');
}

/** As `colorOfScope`, for any one setting: a rule can set the style and not the colour. */
export function settingOfScope(theme: ColorTheme, scope: string, key: 'foreground' | 'fontStyle'): string | undefined {
	let best: string | undefined;
	let bestDepth = 0;
	for (const rule of theme.tokenColors) {
		const color = rule.settings?.[key];
		if (color === undefined || rule.scope === undefined) { continue; }
		const selectors = Array.isArray(rule.scope) ? rule.scope : rule.scope.split(',');
		for (const raw of selectors) {
			const selector = raw.trim();
			if (selector === '' || /\s/.test(selector)) { continue; }
			if (scope === selector || scope.startsWith(selector + '.')) {
				const depth = selector.split('.').length;
				if (depth >= bestDepth) {
					best = color;
					bestDepth = depth;
				}
			}
		}
	}
	return best;
}

/**
 * Each highlight.js class and the TextMate scopes it stands for, most telling
 * first: highlight.js has one `keyword` where a theme may colour `const` and
 * `return` apart, so the class takes the colour of the first scope the theme
 * has a rule for. No scopes means the text colour, for a class nested in
 * another that would otherwise inherit the outer one's. The weights and
 * italics are not the theme's: on a black-and-white printer every hue turns
 * the same grey, and comments, keywords and function names have to stay apart.
 */
const CODE_CLASSES: { selectors: string[]; scopes: string[]; style?: string; themeStyle?: boolean }[] = [
	{ selectors: ['.hljs-comment'], scopes: ['comment'], style: 'font-style: italic;' },
	// Markdown: the text of a `>` quote, and code in backticks or indented. The
	// scopes in full, as VS Code's Markdown grammar gives them: a theme may set
	// its colour on the whole name, and a rule only matches a scope it begins.
	{ selectors: ['.hljs-quote'], scopes: ['markup.quote.markdown'] },
	{ selectors: ['.hljs-code'], scopes: ['markup.inline.raw.string.markdown', 'markup.raw.block.markdown'] },
	// Not highlight.js's: the fences of a fenced block, told apart by markdownSource.ts.
	{ selectors: ['.basicprint-fence'], scopes: ['punctuation.definition.markdown'] },
	{ selectors: ['.hljs-doctag', '.hljs-keyword', '.hljs-formula'], scopes: ['keyword.control', 'keyword', 'storage.type'], style: 'font-weight: 600;' },
	{ selectors: ['.hljs-literal'], scopes: ['constant.language'] },
	{ selectors: ['.hljs-string', '.hljs-meta .hljs-string'], scopes: ['string.quoted', 'string'] },
	{ selectors: ['.hljs-regexp'], scopes: ['string.regexp', 'string'] },
	{ selectors: ['.hljs-number'], scopes: ['constant.numeric'] },
	{ selectors: ['.hljs-symbol'], scopes: ['constant.other.symbol', 'constant'] },
	{ selectors: ['.hljs-bullet'], scopes: ['punctuation.definition.list.begin.markdown', 'markup.list', 'constant.other.symbol'] },
	{ selectors: ['.hljs-link'], scopes: ['markup.underline.link'] },
	{ selectors: ['.hljs-name', '.hljs-selector-tag'], scopes: ['entity.name.tag'] },
	{ selectors: ['.hljs-attr', '.hljs-attribute'], scopes: ['entity.other.attribute-name', 'support.type.property-name'] },
	{ selectors: ['.hljs-selector-id', '.hljs-selector-class'], scopes: ['entity.other.attribute-name.class.css', 'entity.other.attribute-name'] },
	{ selectors: ['.hljs-selector-attr', '.hljs-selector-pseudo'], scopes: ['entity.other.attribute-name.pseudo-class.css', 'entity.other.attribute-name'] },
	{ selectors: ['.hljs-title', '.hljs-title.function_'], scopes: ['entity.name.function'], style: 'font-weight: 600;' },
	{ selectors: ['.hljs-section'], scopes: ['markup.heading', 'entity.name.section'], style: 'font-weight: 600;' },
	{ selectors: ['.hljs-type', '.hljs-class .hljs-title', '.hljs-title.class_'], scopes: ['entity.name.type', 'entity.name.class', 'support.type'] },
	{ selectors: ['.hljs-built_in'], scopes: ['support.type', 'support.function', 'entity.name.type'] },
	{ selectors: ['.hljs-variable', '.hljs-template-variable'], scopes: ['variable.other', 'variable'] },
	{ selectors: ['.hljs-params'], scopes: ['variable.parameter'] },
	{ selectors: ['.hljs-meta'], scopes: ['meta.preprocessor', 'keyword.control.directive'] },
	{ selectors: ['.hljs-punctuation'], scopes: ['punctuation'] },
	{ selectors: ['.hljs-operator'], scopes: ['keyword.operator'] },
	{ selectors: ['.hljs-subst'], scopes: [] },
	{ selectors: ['.hljs-addition'], scopes: ['markup.inserted'] },
	// Not highlight.js's: the columns of CSV source, by csvSource.ts, on the
	// scopes of Rainbow CSV's grammar. Rainbow CSV shows them in the theme's
	// style too, so these take its italics and weights, and no others.
	...[
		'rainbow1', 'keyword.rainbow2', 'entity.name.function.rainbow3', 'comment.rainbow4', 'string.rainbow5',
		'variable.parameter.rainbow6', 'constant.numeric.rainbow7', 'entity.name.type.rainbow8',
		'markup.bold.rainbow9', 'invalid.rainbow10',
	].map((scope, i) => ({ selectors: [`.rainbow${i + 1}`], scopes: [scope], themeStyle: true })),
	{ selectors: ['.hljs-deletion'], scopes: ['markup.deleted'] },
	// Not highlight.js's either: formulas in Markdown source, by mathSource.ts,
	// on the scopes of markdown-math's grammar, innermost first, in the theme's
	// own style as the editor shows them.
	{ selectors: ['.bp-tex'], scopes: ['meta.embedded.math.markdown', 'markup.math.inline.markdown'], themeStyle: true },
	...([
		['delimiter', 'punctuation.definition.math.begin.markdown', 'markup.math.inline.markdown'],
		['comment-sign', 'punctuation.definition.comment.math.tex', 'comment.line.math.tex'],
		['comment', 'comment.line.math.tex'],
		['separator', 'punctuation.line.separator.math.tex', 'line.separator.math.tex'],
		['function-sign', 'punctuation.definition.function.math.tex', 'storage.type.function.math.tex', 'meta.function.math.tex'],
		['function', 'entity.name.function.math.tex', 'storage.type.function.math.tex', 'meta.function.math.tex'],
		['arguments', 'punctuation.definition.arguments.begin.math.tex', 'meta.function.math.tex'],
		['constant-sign', 'punctuation.definition.constant.math.tex', 'constant.character.math.tex'],
		['constant', 'constant.character.math.tex'],
		['other-sign', 'punctuation.definition.constant.math.tex', 'constant.other.general.math.tex'],
		['other', 'constant.other.general.math.tex'],
		['brace', 'punctuation.math.begin.bracket.curly'],
		['paren', 'punctuation.math.begin.bracket.round'],
		['number', 'constant.numeric.math.tex'],
		['operator', 'punctuation.math.operator.latex'],
	] as const).map(([name, ...scopes]) => ({ selectors: [`.bp-tex-${name}`], scopes: [...scopes], themeStyle: true })),
];

/**
 * The stylesheet for highlighted code in a theme's colours. A colour meant for
 * an editor's tinted background may be too pale on white paper — Solarized
 * Light's comments are — so each is darkened, if need be, to a contrast of
 * 4.5:1, the legibility WCAG asks of body text.
 */
export function highlightCss(theme: ColorTheme, themeName: string): string {
	const text = theme.colors['editor.foreground'] ?? theme.colors['foreground'];
	const rules = CODE_CLASSES.map(({ selectors, scopes, style, themeStyle }) => {
		const found = scopes.length > 0 ? firstColor(theme, scopes) : text;
		const color = found ? onPaper(found) : undefined;
		const own = themeStyle ? fontStyleCss(settingOfScope(theme, scopes[0], 'fontStyle')) : '';
		const declarations = [color ? `color: ${color};` : '', style ?? '', own].filter(Boolean).join(' ');
		return declarations ? `${selectors.join(', ')} { ${declarations} }` : '';
	});
	return [`/* Syntax colours of ${themeName.replace(/\*\//g, '')}, tuned for paper. */`,
		...rules.filter(Boolean),
		'.hljs-emphasis { font-style: italic; }',
		'.hljs-strong { font-weight: 700; }'].join('\n');
}

/** A TextMate `fontStyle`, such as `bold italic`, as CSS. */
function fontStyleCss(fontStyle: string | undefined): string {
	const words = fontStyle?.split(/\s+/) ?? [];
	return [
		words.includes('italic') ? 'font-style: italic;' : '',
		words.includes('bold') ? 'font-weight: 600;' : '',
		words.includes('underline') ? 'text-decoration: underline;' : '',
	].filter(Boolean).join(' ');
}

function firstColor(theme: ColorTheme, scopes: string[]): string | undefined {
	for (const scope of scopes) {
		const color = colorOfScope(theme, scope);
		if (color) { return color; }
	}
	return undefined;
}

/**
 * Mermaid's theme variables from a theme's workbench colours, as VS Code's
 * Markdown preview sets them for its `vscode` Mermaid theme, on Mermaid's
 * `base` theme: each variable takes the first colour of its list the theme
 * defines. The preview gets VS Code's defaults for the colours a theme leaves
 * out; a theme file alone does not have them, and Mermaid derives what is
 * missing from the rest. Translucent colours are laid on white, the paper, and
 * the lines, borders and arrows, darkened to 3:1, what WCAG asks of graphics:
 * Light 2026's borders, `#e4e5e6`, all but vanish on it. Two more variables
 * the preview leaves to Mermaid: the border of a Gantt chart's active task,
 * which Mermaid makes as pale as the boxes, and the text on the series'
 * colours, in a mindmap or a timeline, white where it reads better than the
 * theme's own.
 */
export function mermaidThemeVariables(colors: Record<string, string>): Record<string, string> {
	const fg = ['charts.foreground', 'editor.foreground', 'foreground'];
	const line = ['chart.line', 'editorWidget.border', 'focusBorder'];
	const map: [string, string[]][] = [
		['background', ['editor.background']],
		['textColor', fg],
		['lineColor', ['chart.line', 'charts.lines', 'editor.foreground', 'foreground']],
		['primaryColor', ['editorWidget.background']],
		['primaryTextColor', fg],
		['primaryBorderColor', line],
		['mainBkg', ['editorWidget.background']],
		['nodeBorder', line],
		['activeTaskBorderColor', line],
		['secondaryColor', ['input.background', 'editorWidget.background']],
		['secondaryTextColor', ['input.foreground', 'foreground']],
		['secondaryBorderColor', ['input.border', 'editorWidget.border']],
		['tertiaryColor', ['textBlockQuote.background', 'input.background']],
		['tertiaryTextColor', ['foreground']],
		['tertiaryBorderColor', ['textBlockQuote.border', 'editorWidget.border']],
		['clusterBkg', ['editor.background']],
		['clusterBorder', ['chart.guide', 'editorWidget.border']],
		['noteBkgColor', ['textBlockQuote.background', 'editorWidget.background']],
		['noteTextColor', ['foreground']],
		['noteBorderColor', ['textBlockQuote.border', 'editorWidget.border']],
		['errorBkgColor', ['inputValidation.errorBackground', 'editorError.background']],
		['errorTextColor', ['editorError.foreground', 'foreground']],
		['titleColor', fg],
		['edgeLabelBackground', ['editor.background']],
	];
	const series = ['charts.blue', 'charts.green', 'charts.orange', 'charts.red', 'charts.purple', 'charts.yellow'];
	series.forEach((key, i) => map.push([`pie${i + 1}`, [key]], [`cScale${i}`, [key]]));

	const variables: Record<string, string> = {};
	for (const [name, keys] of map) {
		for (const key of keys) {
			const rgb = parseColor(colors[key]);
			if (rgb) {
				variables[name] = toHex(/^line|Border/.test(name) ? darkened(rgb, 3) : rgb);
				break;
			}
		}
	}
	const text = contrastOnWhite(parseColor(variables.textColor) ?? [0, 0, 0]);
	series.forEach((key, i) => {
		const rgb = parseColor(colors[key]);
		// Of two colours, the contrast is the ratio of their contrasts on white.
		if (rgb && contrastOnWhite(rgb) > text / contrastOnWhite(rgb)) {
			variables[`cScaleLabel${i}`] = '#ffffff';
		}
	});
	return variables;
}

/**
 * The backgrounds of a diff in a theme's colours, as custom properties for
 * diff.css: changed lines, and the words changed in them on top. A theme that
 * leaves them out gets VS Code's own defaults for light themes, as on screen.
 * Solid, the words' colour laid on the line's and that on white: translucent
 * cells overlap by a pixel in Edge's print preview, which drew a grid of darker
 * lines over the diff on a screen of ordinary density (Edge 159).
 */
export function diffColorsCss(colors: Record<string, string>): string {
	const sides: ['inserted' | 'removed', string, string][] = [
		['inserted', '#9bb95533', '#9ccc2c40'],
		['removed', '#ff000033', '#ff000033'],
	];
	const declarations = sides.flatMap(([side, line, text]) => {
		const under = parseColor(colors[`diffEditor.${side}LineBackground`]) ?? parseColor(line)!;
		const over = parseColor(colors[`diffEditor.${side}TextBackground`], under) ?? parseColor(text, under)!;
		return [`--diff-${side}-line: ${toHex(under)};`, `--diff-${side}-text: ${toHex(over)};`];
	});
	return `:root { ${declarations.join(' ')} }`;
}

type Rgb = [number, number, number];

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`, laid on white or on another colour; anything else is not a colour here. */
export function parseColor(value: string | undefined, under: Rgb = [255, 255, 255]): Rgb | undefined {
	const m = value?.trim().match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
	if (!m) { return undefined; }
	let hex = m[1];
	if (hex.length <= 4) { hex = [...hex].map(c => c + c).join(''); }
	const channel = (i: number) => parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	const alpha = hex.length === 8 ? channel(3) / 255 : 1;
	return [0, 1, 2].map(i => Math.round(channel(i) * alpha + under[i] * (1 - alpha))) as Rgb;
}

function toHex(rgb: Rgb): string {
	return '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('');
}

/** WCAG contrast of a colour against white. */
export function contrastOnWhite(rgb: Rgb): number {
	const [r, g, b] = rgb.map(c => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	});
	return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** A colour as printed: on white, and darkened towards black until it reads at 4.5:1. */
export function onPaper(value: string): string | undefined {
	const rgb = parseColor(value);
	return rgb && toHex(darkened(rgb, 4.5));
}

function darkened(rgb: Rgb, contrast: number): Rgb {
	while (contrastOnWhite(rgb) < contrast) {
		rgb = rgb.map(c => Math.floor(c * 0.95)) as Rgb;
	}
	return rgb;
}
