// Regenerates a sample printout without launching VS Code, so the stylesheets
// can be worked on in a browser. The rendered fragments below are verbatim
// markdown.api.render output, captured once: everything downstream of the
// renderer -- the alert rewrite, the line splitter, the CSS -- is the real code.
//
//   npm run preview                        (GitHub syntax colours)
//   npm run preview -- path/to/theme.json  (a colour theme's, as basicprint.colors: editor)

const fs = require('fs');
const path = require('path');
const child_process = require('child_process');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'preview.html');

const { splitHighlightedLines, extractCodeInner, indentWidth } = require(path.join(root, 'out/lines.js'));
const { transformAlerts } = require(path.join(root, 'out/alerts.js'));
const { buildDocument } = require(path.join(root, 'out/html.js'));
const { footerCss } = require(path.join(root, 'out/footer.js'));
const { highlightCss, loadTheme } = require(path.join(root, 'out/theme.js'));

const RENDERED_CODE = `<pre><code data-line="0" class="code-line language-typescript" dir="auto"><span class="hljs-comment">/**
 * Commento su
 * piu righe.
 */</span>
<span class="hljs-keyword">const</span> tpl = <span class="hljs-string">\`riga uno &lt;a&gt; &amp; b
riga due <span class="hljs-subst">\${x &gt; <span class="hljs-number">1</span> ? <span class="hljs-string">&quot;si&quot;</span> : <span class="hljs-string">&quot;no&quot;</span>}</span>
riga tre\`</span>;
<span class="hljs-keyword">function</span> <span class="hljs-title function_">f</span>(<span class="hljs-params">a: <span class="hljs-built_in">string</span></span>) { <span class="hljs-keyword">return</span> a; }
<span class="hljs-keyword">const</span> lunga = { alpha: <span class="hljs-number">1</span>, beta: <span class="hljs-number">2</span>, gamma: <span class="hljs-number">3</span>, delta: <span class="hljs-number">4</span>, epsilon: <span class="hljs-number">5</span>, zeta: <span class="hljs-number">6</span>, eta: <span class="hljs-number">7</span>, theta: <span class="hljs-number">8</span>, iota: <span class="hljs-number">9</span>, kappa: <span class="hljs-number">10</span>, lambda: <span class="hljs-number">11</span>, mu: <span class="hljs-number">12</span> };
</code></pre>`;

const QUOTE = '<blockquote data-line="1" class="code-line" dir="auto">\n'
	+ '<p data-line="1" class="code-line" dir="auto">Questo è un blockquote "normale", con una frase'
	+ ' abbastanza lunga da arrivare fino al bordo destro del riquadro e mostrare se il padding a'
	+ ' destra basta.</p>\n</blockquote>';

const ALERTS = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'].map(kind =>
	'<blockquote data-line="2" class="code-line" dir="auto">\n'
	+ `<p data-line="2" class="code-line" dir="auto">[!${kind}]\n`
	+ `Testo dell'alert ${kind.toLowerCase()}, con <strong>grassetto</strong> e accenti: perché città.</p>\n`
	+ '</blockquote>').join('\n');

// The captured fixture happens to contain no tabs, and tabs are the thing a
// browser renders at eight columns unless told otherwise.
const TABBED = [
	'<span class="hljs-keyword">if</span> (indentato) {',
	'\t<span class="hljs-keyword">return</span> <span class="hljs-number">1</span>; <span class="hljs-comment">// una tabulazione</span>',
	'\t\t<span class="hljs-comment">// due tabulazioni</span>',
	'\t\t<span class="hljs-keyword">const</span> annidata = { alpha: <span class="hljs-number">1</span>, beta: <span class="hljs-number">2</span>, gamma: <span class="hljs-number">3</span>, delta: <span class="hljs-number">4</span>, epsilon: <span class="hljs-number">5</span>, zeta: <span class="hljs-number">6</span>, eta: <span class="hljs-number">7</span>, theta: <span class="hljs-number">8</span>, iota: <span class="hljs-number">9</span> }; <span class="hljs-comment">// va a capo, e la continuazione resta rientrata</span>',
	'}',
];

const TAB_SIZE = 4;

const FIRST_LINE = 200;
const lines = splitHighlightedLines(extractCodeInner(RENDERED_CODE));
const rows = lines.concat(TABBED).map((line, i) => {
	const indent = indentWidth(line, TAB_SIZE);
	const style = indent > 0 ? ` style="--wrap-indent: ${indent}ch"` : '';
	return `<tr><td class="ln">${FIRST_LINE + i}</td>`
		+ `<td class="code"${style}>${line === '' ? '&#8203;' : line}</td></tr>`;
});

const media = name => fs.readFileSync(path.join(root, 'media', name), 'utf8');
const themeFile = process.argv[2];
const syntaxCss = themeFile
	? highlightCss(loadTheme(path.resolve(themeFile), f => fs.readFileSync(f, 'utf8')), path.basename(themeFile))
	: media('highlight-github.css');

fs.writeFileSync(out, buildDocument({
	title: 'Print preview',
	baseHref: `file://${root}/`,
	styles: [media('footer.css'), footerCss('full', 'samples/codice.ts', new Date().toLocaleDateString()), media('print.css'), media('code.css'), syntaxCss, ':root { --md-size-code: 9pt; --md-tab-size: 4; }'],
	heading: `samples/codice.ts  ·  lines ${FIRST_LINE}–${FIRST_LINE + rows.length - 1}`,
	body: transformAlerts(`${QUOTE}\n${ALERTS}`)
		+ `\n<h2>Code numbered from ${FIRST_LINE}</h2>\n`
		+ `<table class="basicprint-code"><tbody>\n${rows.join('\n')}\n</tbody></table>`,
}));

console.log(`${path.relative(root, out)}: ${rows.length} lines of code, ${(ALERTS.match(/\[!/g) || []).length} callouts`);

// Safari mangles this page the same way it mangles a real printout.
const edge = '/Applications/Microsoft Edge.app';
const args = fs.existsSync(edge) ? ['-a', edge, out] : [out];
child_process.execFile('open', args, error => {
	if (error) { console.log(`open it by hand: ${out}`); }
});
