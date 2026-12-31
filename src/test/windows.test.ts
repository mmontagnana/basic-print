import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { browserProgram, capitalDrive, localeOfRegistry, plainDrive } from '../windows';

const env = {
	'ProgramFiles': 'C:\\Program Files',
	'ProgramFiles(x86)': 'C:\\Program Files (x86)',
	'LOCALAPPDATA': 'C:\\Users\\Nicolò\\AppData\\Local',
};
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ownChrome = 'C:\\Users\\Nicolò\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const installed = (...files: string[]) => (file: string) => files.includes(file);

test('finds a browser by name, macOS\'s included, for every user or for this one', () => {
	assert.equal(browserProgram('Google Chrome', env, installed(chrome, edge)), chrome);
	assert.equal(browserProgram(' chrome.exe ', env, installed(ownChrome)), ownChrome);
	assert.equal(browserProgram('Microsoft Edge', env, installed(chrome, edge)), edge);
	assert.equal(browserProgram('msedge', { 'ProgramFiles(x86)': env['ProgramFiles(x86)'] }, installed(edge)), edge);
	assert.equal(browserProgram('Google Chrome', env, installed(edge)), undefined);
	assert.equal(browserProgram('Safari', env, () => true), undefined);
});

test('takes a path as it is, with the quotes of "Copy as path" or without', () => {
	assert.equal(browserProgram(chrome, env, installed(chrome)), chrome);
	assert.equal(browserProgram(`"${chrome}"`, env, installed(chrome)), chrome);
	assert.equal(browserProgram('D:\\gone.exe', env, installed(chrome)), undefined);
	assert.equal(browserProgram('/Applications/Safari.app', env, installed(chrome)), undefined);
});

test('writes the drive of a file: URL as browsers do, and leaves other URLs alone', () => {
	assert.equal(plainDrive('file:///c%3A/Users/Nicol%C3%B2/my%20docs/'), 'file:///C:/Users/Nicol%C3%B2/my%20docs/');
	assert.equal(new URL('/images/a.png', plainDrive('file:///c%3A/docs/')).href, 'file:///C:/images/a.png');
	for (const url of ['file:///Users/marco/c%3A/', 'file://server/share/', 'file:///', 'vscode-remote://wsl%2Bubuntu/home/a/']) {
		assert.equal(plainDrive(url), url);
	}
});

test('shows a path with its drive in a capital', () => {
	assert.equal(capitalDrive('c:\\Users\\a.md'), 'C:\\Users\\a.md');
	assert.equal(capitalDrive('docs/a.md'), 'docs/a.md');
	assert.equal(capitalDrive('/home/a.md'), '/home/a.md');
});

test('reads the regional format from the registry', () => {
	const printed = (value: string) => `\r\nHKEY_CURRENT_USER\\Control Panel\\International\r\n    LocaleName    REG_SZ    ${value}\r\n\r\n`;
	assert.equal(localeOfRegistry(printed('it-IT')), 'it-IT');
	assert.equal(localeOfRegistry(printed('de-DE_phoneb')), 'de-DE');
	assert.equal(localeOfRegistry(''), undefined);
});
