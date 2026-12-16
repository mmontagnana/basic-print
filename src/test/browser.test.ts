import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { CHROMIUM_BROWSERS, safariOpensPages } from '../browser';

// LaunchServices' preferences, as `plutil -convert json` gives them on macOS 27.
const prefs = (...handlers: object[]) => ({ LSHandlers: handlers });

test('reads the app that opens HTML files, else the one for https', () => {
	assert.equal(safariOpensPages(prefs(
		{ LSHandlerContentType: 'public.html', LSHandlerRoleAll: 'com.microsoft.edgemac' },
		{ LSHandlerURLScheme: 'https', LSHandlerRoleAll: 'com.apple.safari' })), false);
	assert.equal(safariOpensPages(prefs({ LSHandlerURLScheme: 'https', LSHandlerRoleAll: 'com.google.chrome' })), false);
	assert.equal(safariOpensPages(prefs({ LSHandlerURLScheme: 'https', LSHandlerRoleAll: 'com.apple.Safari' })), true);
	assert.equal(safariOpensPages(prefs({ LSHandlerContentType: 'public.html', LSHandlerRoleViewer: 'com.apple.SafariTechnologyPreview' })), true);
	assert.equal(safariOpensPages(prefs({ LSHandlerURLScheme: 'https', LSHandlerRoleAll: 'org.mozilla.firefox' })), false);
});

test('takes Safari when macOS was never told otherwise', () => {
	assert.equal(safariOpensPages(prefs({ LSHandlerURLScheme: 'mailto', LSHandlerRoleAll: 'com.apple.mail' })), true);
	assert.equal(safariOpensPages({}), true);
	assert.equal(safariOpensPages(undefined), true);
});

test('lists Chrome and Edge first, each browser once', () => {
	assert.deepEqual(CHROMIUM_BROWSERS.slice(0, 2).map(b => b.name), ['Google Chrome', 'Microsoft Edge']);
	assert.equal(new Set(CHROMIUM_BROWSERS.map(b => b.id)).size, CHROMIUM_BROWSERS.length);
});
