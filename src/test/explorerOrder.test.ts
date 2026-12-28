import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { inExplorerOrder } from '../explorerOrder';

const order = (names: string[], options: { sortOrder?: string; lexicographic?: string; reverse?: boolean } = {}) =>
	inExplorerOrder(names.map(name => ({ name })), { sortOrder: 'default', lexicographic: 'default', reverse: false, ...options }).map(file => file.name);

test('orders names as the Explorer does, numbers by their value', () => {
	assert.deepEqual(order(['chapter 10.md', 'chapter 2.md', 'Appendix.md', 'chapter 01.md', 'chapter 1.md', 'è.md', 'f.md']),
		['Appendix.md', 'chapter 1.md', 'chapter 01.md', 'chapter 2.md', 'chapter 10.md', 'è.md', 'f.md']);
	assert.deepEqual(order(['b', 'a', 'c'], { reverse: true }), ['c', 'b', 'a']);
	assert.deepEqual(order(['b', 'a'], { sortOrder: 'mixed' }), ['a', 'b']);
});

test('keeps capitals and small letters apart when the setting says so', () => {
	const names = ['b.md', 'A.md', 'a.md', 'B.md'];
	assert.deepEqual(order(names, { lexicographic: 'upper' }), ['A.md', 'B.md', 'a.md', 'b.md']);
	assert.deepEqual(order(names, { lexicographic: 'lower' }), ['a.md', 'b.md', 'A.md', 'B.md']);
	assert.deepEqual(order(['b', 'Z', '10', '9'], { lexicographic: 'unicode' }), ['10', '9', 'Z', 'b']);
});

test('orders by extension, then by name, a dotfile having none', () => {
	assert.deepEqual(order(['b.ts', 'a.TS', 'z.css', '.eslintrc.json', 'LICENSE', 'a.b.md'], { sortOrder: 'type' }),
		['.eslintrc.json', 'LICENSE', 'z.css', 'a.b.md', 'a.TS', 'b.ts']);
});

test('puts the latest changed first, then by name', () => {
	const files = [{ name: 'old', mtime: 1 }, { name: 'b', mtime: 5 }, { name: 'a', mtime: 5 }];
	const names = (reverse: boolean) => inExplorerOrder(files, { sortOrder: 'modified', lexicographic: 'default', reverse }).map(file => file.name);
	assert.deepEqual(names(false), ['a', 'b', 'old']);
	assert.deepEqual(names(true), ['old', 'b', 'a']);
});
