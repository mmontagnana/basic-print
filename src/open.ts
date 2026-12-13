import * as child_process from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';

const PREFIX = 'basicprint-';
const MAX_AGE_MS = 60 * 60 * 1000;

export async function openForPrinting(html: string, basename: string, browserPath: string): Promise<void> {
	const file = tempFile(basename, 'html');
	await fs.promises.writeFile(file, html, 'utf8');
	await openInBrowser(file, browserPath);
}

/** A PDF the browser cannot reach, on a remote machine: copied here first. */
export async function openPdfCopy(data: Uint8Array, basename: string, browserPath: string): Promise<void> {
	const file = tempFile(basename.replace(/\.pdf$/i, ''), 'pdf');
	await fs.promises.writeFile(file, data);
	await openInBrowser(file, browserPath);
}

function tempFile(basename: string, extension: string): string {
	const safe = basename.replace(/[^\w.\-]+/g, '_').slice(0, 60) || 'document';
	return path.join(os.tmpdir(), `${PREFIX}${safe}-${Date.now()}.${extension}`);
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
		if (!entry.startsWith(PREFIX) || !/\.(html|pdf)$/.test(entry)) {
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
