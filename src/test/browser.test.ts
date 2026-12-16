import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { CHROMIUM_BROWSERS, isSafari } from '../browser';

test('tells Safari, Technology Preview included, from other browsers', () => {
	assert.equal(isSafari('com.apple.Safari'), true);
	assert.equal(isSafari('com.apple.SafariTechnologyPreview'), true);
	assert.equal(isSafari('com.microsoft.edgemac'), false);
	assert.equal(isSafari('org.mozilla.firefox'), false);
	assert.equal(isSafari(''), false);
});

test('lists Chrome and Edge first, each browser once', () => {
	assert.deepEqual(CHROMIUM_BROWSERS.slice(0, 2).map(b => b.name), ['Google Chrome', 'Microsoft Edge']);
	assert.equal(new Set(CHROMIUM_BROWSERS.map(b => b.id)).size, CHROMIUM_BROWSERS.length);
});
