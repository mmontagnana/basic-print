import * as child_process from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { CHROMIUM_BROWSERS, safariOpensPages } from './browser';

const PREFIX = 'basicprint-';
const MAX_AGE_MS = 60 * 60 * 1000;
const LAUNCH_SERVICES = path.join(os.homedir(), 'Library/Preferences/com.apple.LaunchServices/com.apple.launchservices.secure.plist');

/** Where the Safari notices remember they were shown: set on activation. */
let notices: vscode.Memento | undefined;

export function rememberNoticesIn(state: vscode.Memento): void {
	notices = state;
}

export async function openForPrinting(html: string, basename: string, browserPath: string): Promise<void> {
	const file = tempFile(basename, 'html');
	await fs.promises.writeFile(file, html, 'utf8');
	if (browserPath.trim() === '' && await safariIsDefault()) {
		const browser = await openInChromium(file);
		void noticeSafari(browser?.name);
		if (browser) {
			return;
		}
	}
	await openInBrowser(file, browserPath);
}

/** Asked at every printout, not once: the default browser may change meanwhile. */
async function safariIsDefault(): Promise<boolean> {
	if (!fs.existsSync(LAUNCH_SERVICES)) {
		return true;
	}
	return new Promise(resolve => {
		child_process.execFile('plutil', ['-convert', 'json', '-o', '-', LAUNCH_SERVICES], (error, stdout) => {
			try {
				resolve(!error && safariOpensPages(JSON.parse(stdout)));
			} catch {
				resolve(false);
			}
		});
	});
}

/** The first Chromium-based browser `open -b` finds installed, which it opens the file in. */
async function openInChromium(file: string): Promise<{ name: string } | undefined> {
	for (const browser of CHROMIUM_BROWSERS) {
		const opened = await new Promise<boolean>(resolve =>
			child_process.execFile('open', ['-b', browser.id, file], error => resolve(!error)));
		if (opened) {
			return browser;
		}
	}
	return undefined;
}

/** Said once: with a browser to print in instead, and again, once, without one. */
async function noticeSafari(browser: string | undefined): Promise<void> {
	const key = browser ? 'safariNotice.replaced' : 'safariNotice.kept';
	if (!notices || notices.get<boolean>(key)) {
		return;
	}
	await notices.update(key, true);
	const problems = 'Safari leaves out the footer, can split diagrams across pages, and numbers every equation (1).';
	const choose = 'Choose Browser';
	const answer = browser
		? await vscode.window.showInformationMessage(
			`Printing in ${browser}, not in Safari, the default browser: ${problems} To choose the browser, set basicprint.browserPath.`, choose)
		: await vscode.window.showWarningMessage(
			`Printing in Safari, the default browser. ${problems} A Chromium-based browser, such as Chrome or Edge, prints them right.`);
	if (answer === choose) {
		await vscode.commands.executeCommand('workbench.action.openSettings', 'basicprint.browserPath');
	}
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
