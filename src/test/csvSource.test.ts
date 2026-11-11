import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { rainbowCsv } from '../csvSource';

const strip = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('colours each field by column, the separator with the field before it', () => {
	assert.equal(rainbowCsv('a,b,c\n1,2,3', ','),
		'<span class="rainbow1">a,</span><span class="rainbow2">b,</span><span class="rainbow3">c</span>\n'
		+ '<span class="rainbow1">1,</span><span class="rainbow2">2,</span><span class="rainbow3">3</span>');
});

test('starts again from the first colour after the tenth column', () => {
	const html = rainbowCsv('0,1,2,3,4,5,6,7,8,9,10,11', ',');
	assert.match(html, /<span class="rainbow10">9,<\/span><span class="rainbow1">10,<\/span><span class="rainbow2">11<\/span>$/);
});

test('keeps a quoted separator, doubled quotes and a line break inside one field', () => {
	const text = 'A-002;Pera;"Arrivo il 3; lotto ""bio""";2,10\nB-010;"Stagionatura lunga,\ntaglio a mano";x';
	const html = rainbowCsv(text, ';');
	assert.equal(strip(html), text);
	assert.match(html, /<span class="rainbow3">&quot;Arrivo il 3; lotto &quot;&quot;bio&quot;&quot;&quot;;<\/span><span class="rainbow4">2,10<\/span>/);
	assert.match(html, /<span class="rainbow2">&quot;Stagionatura lunga,\ntaglio a mano&quot;;<\/span><span class="rainbow3">x<\/span>/);
});

test('allows spaces before an opening quote, as Rainbow CSV does', () => {
	assert.match(rainbowCsv('a, "b,c",d', ','), /<span class="rainbow2"> &quot;b,c&quot;,<\/span><span class="rainbow3">d<\/span>/);
});

test('reads a quote inside a field as a character', () => {
	assert.match(rainbowCsv('pollici 5",b', ','), /<span class="rainbow1">pollici 5&quot;,<\/span><span class="rainbow2">b<\/span>/);
});

test('changes not a character: empty fields, CRLF, tabs, a trailing newline', () => {
	for (const [text, delimiter] of [['a,,c\r\n,,\r\n', ','], ['x\ty\t\nz', '\t'], ['<b>&amp;</b>|q', '|']]) {
		assert.equal(strip(rainbowCsv(text, delimiter)), text);
	}
	assert.equal(rainbowCsv('a,,c', ','), '<span class="rainbow1">a,</span><span class="rainbow2">,</span><span class="rainbow3">c</span>');
});
