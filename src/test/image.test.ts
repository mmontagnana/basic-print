import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { IMAGE_SCRIPT, imageBody } from '../image';

test('sets the picture in a figure of its own, its name as the text', () => {
	assert.equal(imageBody('file:///a/b%20c.png', 'b c.png'),
		'<figure class="basicprint-image"><img src="file:///a/b%20c.png" alt="b c.png"></figure>');
	assert.equal(imageBody('data:image/png;base64,AA', '"x" & <y>.png'),
		'<figure class="basicprint-image"><img src="data:image/png;base64,AA" alt="&quot;x&quot; &amp; &lt;y&gt;.png"></figure>');
});

test('turns the paper with a stylesheet, and holds the print back for it', () => {
	assert.match(IMAGE_SCRIPT, /@page \{ size: landscape; \}/);
	assert.match(IMAGE_SCRIPT, /window\.basicprintReady = /);
});

test('turns the paper only when the picture prints larger on it', () => {
	// The script's own rule, run here on sizes: a small one, a screenshot, a near square.
	const rule = IMAGE_SCRIPT.match(/const scale = (.*);\n/)![1];
	const landscape = (naturalWidth: number, naturalHeight: number) => {
		const img = { naturalWidth, naturalHeight };
		const scale = new Function('img', `return ${rule}`)(img) as (w: number, h: number) => number;
		return scale(1000, 720) > scale(720, 1000);
	};
	assert.equal(landscape(160, 80), false);
	assert.equal(landscape(2880, 1800), true);
	assert.equal(landscape(1000, 990), false);
	assert.equal(landscape(1200, 400), true);
	assert.equal(landscape(800, 3000), false);
});
