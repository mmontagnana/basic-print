import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { ansiToHtml } from '../ansi';

const E = '\x1b';

test('escapes plain text and leaves it otherwise alone', () => {
	assert.equal(ansiToHtml('a < b & c\nnext'), 'a &lt; b &amp; c\nnext');
});

test('colours the sixteen colours and bold, and closes on reset', () => {
	assert.equal(ansiToHtml(`${E}[0;31mZeroDivisionError${E}[0m: division by zero`),
		'<span style="color: #cd3131">ZeroDivisionError</span>: division by zero');
	assert.equal(ansiToHtml(`${E}[1;32mok${E}[0m`), '<span style="color: #107c10; font-weight: bold">ok</span>');
	assert.equal(ansiToHtml(`${E}[94mbright${E}[39m`), '<span style="color: #3b8eea">bright</span>');
});

test('reads 256 colours and true colour, for text and background', () => {
	assert.equal(ansiToHtml(`${E}[38;5;28;01mdef${E}[39;00m f`), '<span style="color: #008700; font-weight: bold">def</span> f');
	assert.equal(ansiToHtml(`${E}[38;5;241;43m1${E}[39;49m`), '<span style="color: #626262; background: #dbddaa">1</span>');
	assert.equal(ansiToHtml(`${E}[38;2;255;0;128mx${E}[m`), '<span style="color: #ff0080">x</span>');
});

test('backgrounds are made paler, for dark text to read on them', () => {
	assert.equal(ansiToHtml(`${E}[43mx${E}[49m`), '<span style="background: #dbddaa">x</span>');
	assert.equal(ansiToHtml(`${E}[48;2;0;0;0mx`), '<span style="background: #aaaaaa">x</span>');
});

test('a change of style closes one span and opens the next', () => {
	assert.equal(ansiToHtml(`${E}[31mred${E}[34mblue${E}[0m`),
		'<span style="color: #cd3131">red</span><span style="color: #0451a5">blue</span>');
});

test('a span left open at the end is closed', () => {
	assert.equal(ansiToHtml(`${E}[31mred`), '<span style="color: #cd3131">red</span>');
});

test('drops other escape sequences', () => {
	assert.equal(ansiToHtml(`${E}[2K${E}[1Aline${E}]0;title\x07`), 'line');
});

test('a carriage return writes over the line, as a progress bar does', () => {
	assert.equal(ansiToHtml('\rprogress   0%\rprogress  50%\rprogress 100%\ndone'), 'progress 100%\ndone');
	assert.equal(ansiToHtml('long text\rshort'), 'shorttext');
	assert.equal(ansiToHtml('kept\r\nnext'), 'kept\nnext');
});

test('a carriage return counts characters, not the codes that colour them', () => {
	assert.equal(ansiToHtml(`${E}[32mDownloading 100%${E}[0m\rDone`), 'Done<span style="color: #107c10">loading 100%</span>');
	assert.equal(ansiToHtml(`${E}[31mred${E}[0m\r${E}[34mb${E}[0m`),
		'<span style="color: #0451a5">b</span><span style="color: #cd3131">ed</span>');
});

test('"erase line" clears the line, or its part before or after the cursor', () => {
	assert.equal(ansiToHtml(`Downloading 100%\r${E}[KDone`), 'Done');
	assert.equal(ansiToHtml(`Downloading 100%\r${E}[2KDone\nnext`), 'Done\nnext');
	assert.equal(ansiToHtml(`${E}[2K\rDownloading\r${E}[0KDone`), 'Done');
	assert.equal(ansiToHtml(`abc${E}[1Kd`), '   d');
	assert.equal(ansiToHtml(`abc${E}[2Kd`), '   d');
});

test('a style runs on across lines in one span', () => {
	assert.equal(ansiToHtml(`${E}[31ma\nb${E}[0m\nc`), '<span style="color: #cd3131">a\nb</span>\nc');
});
