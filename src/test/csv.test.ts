import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { csvKind, csvTable, hasHeader, parseCsv, sniffDelimiter } from '../csv';

test('recognises delimited files by extension and by languageId, never by content', () => {
	assert.deepEqual(csvKind('/a/dati.csv', 'plaintext'), {});
	assert.deepEqual(csvKind('/a/DATI.CSV', 'plaintext'), {});
	assert.deepEqual(csvKind('/a/dati.tsv', 'plaintext'), { delimiter: '\t' });
	assert.deepEqual(csvKind('/a/dati.psv', 'plaintext'), { delimiter: '|' });
	assert.deepEqual(csvKind('Untitled-1', 'csv'), {});
	assert.deepEqual(csvKind('/a/dati.txt', 'csv (semicolon)'), { delimiter: ';' });
	assert.equal(csvKind('/a/note.txt', 'plaintext'), undefined);
	assert.equal(csvKind('/a/csv/readme.md', 'markdown'), undefined);
});

test('parses quoted fields with separators, quotes and line breaks in them', () => {
	const text = 'nome,nota\r\n"Rossi, Mario","dice ""ciao""\ne va"\r\nBianchi,\r\n';
	assert.deepEqual(parseCsv(text, ','), [
		['nome', 'nota'],
		['Rossi, Mario', 'dice "ciao"\ne va'],
		['Bianchi', ''],
	]);
});

test('drops the BOM and keeps a last line with no line break', () => {
	assert.deepEqual(parseCsv('﻿a;b\n1;2', ';'), [['a', 'b'], ['1', '2']]);
});

test('stops after the records asked for', () => {
	assert.deepEqual(parseCsv('a\nb\nc\n', ',', 2), [['a'], ['b']]);
});

test('guesses the separator from the shape of the lines', () => {
	// Italian Excel: semicolons, and decimal commas that a comma split would scatter.
	assert.equal(sniffDelimiter('prodotto;prezzo;qta\nmela;1,20;3\npera;0,90;12\n'), ';');
	assert.equal(sniffDelimiter('a,b,c\n1,2,3\n4,5,6\n'), ',');
	assert.equal(sniffDelimiter('a\tb\n"x, y"\t2\n'), '\t');
	assert.equal(sniffDelimiter('a|b\n1|2\n'), '|');
	// A comma inside quotes does not count.
	assert.equal(sniffDelimiter('a;b\n"1,5";"2,5"\n"3,5";"4,5"\n'), ';');
	// One column: nothing to go on, the comma is the default.
	assert.equal(sniffDelimiter('solo\nuna\ncolonna\n'), ',');
});

test('renders a header, pads short rows and escapes the cells', () => {
	const { html, columns } = csvTable(['a', 'b', 'c'], [['<x>', 'y & z'], ['1']]);
	assert.equal(columns, 3);
	assert.match(html, /<thead><tr><th>a<\/th><th>b<\/th><th>c<\/th><\/tr><\/thead>/);
	assert.match(html, /<tr><td>&lt;x&gt;<\/td><td>y &amp; z<\/td><td><\/td><\/tr>/);
	assert.equal((html.match(/<td/g) ?? []).length, 6);
});

test('right-aligns columns of numbers only', () => {
	const { html } = csvTable(['n', 'eur', 'data', 'mix'], [
		['1', '1.234,56', '2024-01-31', '12'],
		['22', '-0,5', '2024-02-01', 'n/d'],
		['', "1'000", '2024-03-01', '3'],
	]);
	assert.match(html, /<th class="num">n<\/th><th class="num">eur<\/th><th>data<\/th><th>mix<\/th>/);
});

test('asks for landscape when the columns would not fit across portrait paper', () => {
	assert.equal(csvTable(['a', 'b'], [['1', '2']]).landscape, false);
	const wide = Array.from({ length: 12 }, (_, i) => `colonna numero ${i}`);
	assert.equal(csvTable(wide, [wide]).landscape, true);
	// One long free-text column wraps, it does not turn the page.
	assert.equal(csvTable(['id', 'descrizione'], [['1', 'x'.repeat(500)]]).landscape, false);
});

test('marks for breaking only the cells with a word too long to wrap', () => {
	const url = 'https://www.example.com/prodotti/aceto-balsamico-di-modena';
	const { html } = csvTable(['nota'], [['Arrivo previsto il 3 novembre'], [url]]);
	assert.match(html, /<td>Arrivo previsto il 3 novembre<\/td>/);
	assert.match(html, /<td class="long">https:/);
});

test('leaves codes left-aligned and their leading zeros alone', () => {
	const { html } = csvTable(['città', 'cap', 'prefisso', 'anno', 'pezzi'], [
		['Roma', '00195', '06', '2024', '3'],
		['Bologna', '40121', '051', '2025', '120'],
	]);
	assert.match(html, /<th>cap<\/th><th>prefisso<\/th><th>anno<\/th><th class="num">pezzi<\/th>/);
	assert.match(html, /<td>00195<\/td><td>06<\/td>/);
});

test('prints no header row when told there is none', () => {
	const { html } = csvTable(undefined, [['a', '1']]);
	assert.doesNotMatch(html, /<thead>/);
	assert.match(html, /<tbody>\n<tr><td>a<\/td><td class="num">1<\/td><\/tr>/);
});

const records = (text: string) => parseCsv(text, ';');

test('tells a header from a first row of data', () => {
	const data = 'A-001;Mela Golden;Frutta;1,20;340\nA-002;Pera Abate;Frutta;2,10;85\n'
		+ 'B-010;Parmigiano;Formaggi;24,90;12\nB-011;Gorgonzola;Formaggi;14,50;7\n';
	assert.equal(hasHeader(records(`Codice;Prodotto;Categoria;Prezzo;Quantità\n${data}`)), true);
	assert.equal(hasHeader(records(data)), false);
	// Dates and codes of one length: a header has another length.
	assert.equal(hasHeader(records('data;cap\n2024-01-31;00195\n2024-02-01;40121\n')), true);
	assert.equal(hasHeader(records('2024-01-30;00184\n2024-01-31;00195\n2024-02-01;40121\n')), false);
});

test('assumes a header when nothing tells', () => {
	assert.equal(hasHeader(records('Mario;Rossi\nAnna;Verdi\nLuca;Bianchi\n')), true);
	assert.equal(hasHeader(records('solo una riga\n')), true);
	assert.equal(hasHeader([]), true);
});
