import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as path from 'path';
import { colorOfScope, contrastOnWhite, diffColorsCss, highlightCss, loadTheme, mermaidThemeVariables, onPaper, parseColor, parseJsonc } from '../theme';

test('reads JSON with comments and trailing commas, leaving strings alone', () => {
	const json = parseJsonc(`{
		// a comment
		"name": "http://example.com/a//b", /* another */
		"list": [1, 2, /* last */ ],
		"colors": { "a": "#fff", },
	}`);
	assert.deepEqual(json, { name: 'http://example.com/a//b', list: [1, 2], colors: { a: '#fff' } });
});

test('follows include, the including file winning', () => {
	const files: Record<string, string> = {
		[path.join('/t', 'light_modern.json')]: '{ "include": "./light_plus.json", "colors": { "editor.background": "#ffffff" } }',
		[path.join('/t', 'light_plus.json')]: `{ "include": "./light_vs.json",
			"colors": { "editor.background": "#fffffe", "editor.foreground": "#000000" },
			"tokenColors": [{ "scope": "keyword", "settings": { "foreground": "#0000ff" } }] }`,
		[path.join('/t', 'light_vs.json')]: '{ "tokenColors": [{ "scope": "comment", "settings": { "foreground": "#008000" } }] }',
	};
	const theme = loadTheme(path.join('/t', 'light_modern.json'), f => files[f]);
	assert.deepEqual(theme.colors, { 'editor.background': '#ffffff', 'editor.foreground': '#000000' });
	assert.equal(colorOfScope(theme, 'comment.line'), '#008000');
	assert.equal(colorOfScope(theme, 'keyword.control'), '#0000ff');
});

test('reads tokenColors from the JSON file a theme names', () => {
	const files: Record<string, string> = {
		[path.join('/t', 'theme.json')]: '{ "tokenColors": "./tokens.json" }',
		[path.join('/t', 'tokens.json')]: '{ "tokenColors": [{ "scope": "string", "settings": { "foreground": "#a31515" } }] }',
	};
	assert.equal(colorOfScope(loadTheme(path.join('/t', 'theme.json'), f => files[f]), 'string.quoted'), '#a31515');
});

test('matches scopes as TextMate does', () => {
	const theme = {
		colors: {},
		tokenColors: [
			{ scope: 'keyword', settings: { foreground: '#111111' } },
			{ scope: 'keyword.control', settings: { foreground: '#222222' } },
			{ scope: 'keyword', settings: { foreground: '#333333' } },
			{ scope: 'string, constant.numeric', settings: { foreground: '#444444' } },
			{ scope: ['entity.name.function', 'support.function'], settings: { foreground: '#555555' } },
			{ scope: 'source.ts comment', settings: { foreground: '#666666' } },
			{ scope: 'variable', settings: { fontStyle: 'italic' } },
		],
	};
	assert.equal(colorOfScope(theme, 'keyword.control.flow'), '#222222', 'the longer selector wins');
	assert.equal(colorOfScope(theme, 'keyword.operator'), '#333333', 'a later rule wins at equal length');
	assert.equal(colorOfScope(theme, 'constant.numeric.decimal'), '#444444');
	assert.equal(colorOfScope(theme, 'support.function'), '#555555');
	assert.equal(colorOfScope(theme, 'comment'), undefined, 'descendant selectors are passed over');
	assert.equal(colorOfScope(theme, 'variable'), undefined, 'a rule with no colour does not count');
	assert.equal(colorOfScope(theme, 'keywords'), undefined, 'a prefix must end at a dot');
});

// The syntax rules of Claude Light V2, from the Basic Theme extension, in excerpt.
const CLAUDE = {
	colors: { 'editor.foreground': '#0b0b0b' },
	tokenColors: [
		{ scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#6e7687' } },
		{ scope: ['keyword', 'storage.type', 'storage.modifier'], settings: { foreground: '#8100c2' } },
		{ scope: ['keyword.operator'], settings: { foreground: '#14181f' } },
		{ scope: ['string'], settings: { foreground: '#008000' } },
		{ scope: ['constant.numeric', 'constant.language'], settings: { foreground: '#008080' } },
		{ scope: ['entity.name.function', 'support.function'], settings: { foreground: '#0051c2' } },
		{ scope: ['markup.quote'], settings: { foreground: '#6e7687' } },
		{ scope: ['markup.inline.raw.string.markdown'], settings: { foreground: '#b34a00' } },
	],
};

test('writes code colours, with the weights a monochrome printer needs', () => {
	const css = highlightCss(CLAUDE, 'Claude Light V2');
	assert.match(css, /^\/\* Syntax colours of Claude Light V2/);
	assert.match(css, /\.hljs-comment \{ color: #6e7687; font-style: italic; \}/);
	assert.match(css, /\.hljs-quote \{ color: #6e7687; \}/, 'a Markdown quote, not italic');
	assert.match(css, /\.hljs-code \{ color: #b34a00; \}/);
	assert.match(css, /\.hljs-keyword, \.hljs-formula \{ color: #8100c2; font-weight: 600; \}/);
	assert.match(css, /\.hljs-operator \{ color: #14181f; \}/);
	assert.match(css, /\.hljs-title\.function_ \{ color: #0051c2; font-weight: 600; \}/);
	assert.match(css, /\.hljs-subst \{ color: #0b0b0b; \}/, 'nested in a string, it takes the text colour back');
	assert.match(css, /\.hljs-section \{ font-weight: 600; \}/, 'no colour in the theme, the weight stays');
	assert.doesNotMatch(css, /\.hljs-params/, 'nothing to say, no rule');
});

test('darkens only the colours too pale for paper', () => {
	assert.equal(onPaper('#6e7687'), '#6e7687');
	assert.equal(onPaper('#008000'), '#008000');
	const solarizedComment = onPaper('#93A1A1')!;
	assert.notEqual(solarizedComment, '#93a1a1');
	assert.ok(contrastOnWhite(parseColor(solarizedComment)!) >= 4.5);
	assert.equal(onPaper('red'), undefined);
});

test('lays translucent colours on white', () => {
	assert.deepEqual(parseColor('#0b0b0b66'), [157, 157, 157]);
	assert.deepEqual(parseColor('#fff'), [255, 255, 255]);
	assert.deepEqual(parseColor('#00000000'), [255, 255, 255]);
	assert.equal(parseColor('rgb(0,0,0)'), undefined);
});

test('maps workbench colours onto Mermaid as the preview does', () => {
	const variables = mermaidThemeVariables({
		'editor.background': '#fcfcfb',
		'editor.foreground': '#0b0b0b',
		'charts.lines': '#0b0b0b66',
		'chart.line': '#c6613f',
		'editorWidget.background': '#ffffff',
		'editorWidget.border': '#e1e0d9',
		'textBlockQuote.background': '#eae9e4',
		'charts.blue': '#256abf',
	});
	assert.equal(variables.primaryColor, '#ffffff');
	assert.equal(variables.primaryBorderColor, '#c6613f', 'chart.line comes before the widget border');
	assert.equal(variables.lineColor, '#c6613f');
	assert.equal(variables.clusterBorder, '#91918d', 'too pale for paper: darkened to 3:1');
	assert.equal(variables.noteBkgColor, '#eae9e4');
	assert.equal(variables.tertiaryTextColor, undefined, 'no colour of its list is set');
	assert.equal(variables.pie1, '#256abf');
	assert.equal(variables.cScale0, '#256abf');
	assert.equal(variables.pie2, undefined);
	assert.equal(variables.activeTaskBorderColor, '#c6613f', 'Mermaid would take the pale fill of the boxes');
});

test('writes in white on the series\' colours where it reads better than the text', () => {
	const variables = mermaidThemeVariables({
		'editor.foreground': '#202020',
		'charts.green': '#388a34',
		'charts.orange': '#d18616',
		'charts.red': '#ad0707',
	});
	assert.equal(variables.cScaleLabel0, undefined, 'the theme has no blue');
	assert.equal(variables.cScaleLabel1, '#ffffff');
	assert.equal(variables.cScaleLabel2, undefined, 'the text reads better on orange');
	assert.equal(variables.cScaleLabel3, '#ffffff');
});

test('falls back along the list, and lays translucent lines on white', () => {
	const variables = mermaidThemeVariables({ 'charts.lines': '#0b0b0b66', foreground: '#333333' });
	assert.equal(variables.lineColor, '#8d8d8d', '#9d9d9d on white, darkened to 3:1');
	assert.equal(variables.textColor, '#333333');
});

test('colours CSV columns on Rainbow CSV\'s scopes, in the theme\'s own style', () => {
	const theme = {
		colors: {},
		tokenColors: [
			{ scope: 'keyword', settings: { foreground: '#8100c2' } },
			{ scope: 'comment', settings: { foreground: '#6e7687', fontStyle: 'italic' } },
			{ scope: 'markup.bold', settings: { fontStyle: 'bold' } },
		],
	};
	const css = highlightCss(theme, 'x');
	assert.match(css, /\.rainbow2 \{ color: #8100c2; \}/);
	assert.match(css, /\.rainbow4 \{ color: #6e7687; font-style: italic; \}/);
	assert.match(css, /\.rainbow9 \{ font-weight: 600; \}/);
	assert.doesNotMatch(css, /\.rainbow1 /, 'no rule for the first column: the text colour');
});

test('diff colours: the theme\'s, else VS Code\'s defaults for light themes', () => {
	const css = diffColorsCss({ 'diffEditor.insertedLineBackground': '#00ff0020', 'diffEditor.removedTextBackground': 'red' });
	assert.match(css, /--diff-inserted-line: #dfffdf;/, 'solid: translucent cells show where they overlap');
	assert.match(css, /--diff-removed-line: #ffcccc;/);
	assert.match(css, /--diff-inserted-text: #cef2b2;/, 'laid on its line');
	assert.match(css, /--diff-removed-text: #ffa3a3;/);
});
