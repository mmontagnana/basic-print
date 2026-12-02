import * as child_process from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';

const PREFIX = 'basicprint-';
const MAX_AGE_MS = 60 * 60 * 1000;

export async function openForPrinting(html: string, basename: string, browserPath: string): Promise<void> {
	const safe = basename.replace(/[^\w.\-]+/g, '_').slice(0, 60) || 'document';
	const file = path.join(os.tmpdir(), `${PREFIX}${safe}-${Date.now()}.html`);
	await fs.promises.writeFile(file, html, 'utf8');
	await openInBrowser(file, browserPath);
}

/**
 * Opens a file in the browser of `basicprint.browserPath`, or else in the
 * application macOS opens its kind with: the default browser for a page, for a
 * PDF whatever reads PDFs, usually Preview.
 */
export async function openInBrowser(file: string, browserPath: string): Promise<void> {
	if (browserPath.trim() === '') {
		await vscode.env.openExternal(vscode.Uri.file(file));
		return;
	}
	await new Promise<void>((resolve, reject) => {
		child_process.execFile('open', ['-a', browserPath, file], error => {
			error ? reject(error) : resolve();
		});
	});
}

/**
 * The browser may still be reading the file we just wrote, so nothing is
 * deleted on the way out — stale files go on the next activation instead.
 */
export async function cleanOldTempFiles(): Promise<void> {
	const dir = os.tmpdir();
	let entries: string[];
	try {
		entries = await fs.promises.readdir(dir);
	} catch {
		return;
	}
	const cutoff = Date.now() - MAX_AGE_MS;
	for (const entry of entries) {
		if (!entry.startsWith(PREFIX) || !entry.endsWith('.html')) {
			continue;
		}
		const file = path.join(dir, entry);
		try {
			const stat = await fs.promises.stat(file);
			if (stat.mtimeMs < cutoff) {
				await fs.promises.unlink(file);
			}
		} catch {
			// Someone else's temp file, or already gone.
		}
	}
}
