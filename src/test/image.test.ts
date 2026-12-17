import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { IMAGE_SCRIPT, imageBody } from '../image';

test('sets the picture in a figure of its own, its name as the text', () => {
	assert.equal(imageBody('file:///a/b%20c.png', 'b c.png'),
		'<figure class="basicprint-image"><img src="file:///a/b%20c.png" alt="b c.png"></figure>');
	assert.equal(imageBody('data:image/png;base64,AA', '"x" & <y>.png'),
		'<figure class="basicprint-image"><img src="data:image/png;base64,AA" alt="&quot;x&quot; &amp; &lt;y&gt;.png"></figure>');
});

test('turns the paper only for a picture wider than tall and than portrait paper, and holds the print back for it', () => {
	assert.match(IMAGE_SCRIPT, /naturalWidth > img\.naturalHeight && img\.naturalWidth > 700/);
	assert.match(IMAGE_SCRIPT, /@page \{ size: landscape; \}/);
	assert.match(IMAGE_SCRIPT, /window\.basicprintReady = /);
});
