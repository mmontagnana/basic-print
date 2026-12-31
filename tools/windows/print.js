// Run by check.ps1 as the tests of a VS Code window on Windows, with Basic
// Print installed from its package: prints the samples and lets VS Code close.
// Each printout, and the browsers its file was found open in, go in
// BP_OUT/printed.json. What goes wrong is written there too, not thrown.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vscode = require('vscode');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const out = process.env.BP_OUT;
const printed = [];

const files = () => new Set(fs.readdirSync(os.tmpdir()).filter(name => name.startsWith('basicprint-')));

/**
 * Closes the browsers, on GitHub's machine only: one already open is handed the
 * file by a program gone at once, and could not be told from none.
 */
function closeBrowsers() {
	if (process.env.GITHUB_ACTIONS) {
		for (const name of ['msedge.exe', 'chrome.exe', 'firefox.exe']) {
			try { execFileSync('taskkill', ['/F', '/T', '/IM', name], { stdio: 'ignore' }); } catch { /* not running */ }
		}
	}
}

/** The programs started with a printout's name on their command line. */
function openedIn(name) {
	const list = execFileSync('powershell', ['-NoProfile', '-Command',
		'Get-CimInstance Win32_Process | Select-Object Name, CommandLine | ConvertTo-Json -Compress'], { encoding: 'utf8', maxBuffer: 1e8 });
	return [...new Set(JSON.parse(list).filter(p => p.Name !== 'powershell.exe' && p.CommandLine?.includes(name)).map(p => `${p.Name}: ${p.CommandLine.slice(-160)}`))];
}

async function print(label, command, { args = [], browser = 'No Such Browser', settings = {} } = {}) {
	const config = vscode.workspace.getConfiguration('basicprint');
	const all = { browserPath: browser, ...settings };
	for (const [key, value] of Object.entries(all)) {
		await config.update(key, value, vscode.ConfigurationTarget.Global);
	}
	if (browser !== 'No Such Browser') {
		closeBrowsers();
	}
	const before = files();
	let error;
	await Promise.race([vscode.commands.executeCommand(command, ...args).then(undefined, e => { error = String(e); }), wait(20000)]);
	const made = [...files()].filter(name => !before.has(name));
	for (const name of made) {
		fs.copyFileSync(path.join(os.tmpdir(), name), path.join(out, label + path.extname(name)));
	}
	let opened;
	if (browser !== 'No Such Browser') {
		const name = made[0] ?? path.basename(args[0].fsPath);
		for (let i = 0; i < 8 && !opened?.length; i++) {
			await wait(500);
			opened = openedIn(name);
		}
	}
	printed.push({ label, browser, made, opened, error });
	for (const key of Object.keys(settings)) {
		await config.update(key, undefined, vscode.ConfigurationTarget.Global);
	}
}

exports.run = async function () {
	try {
		const folder = vscode.workspace.workspaceFolders[0].uri;
		const file = name => vscode.Uri.joinPath(folder, ...name.split('/'));
		const open = async uri => vscode.window.showTextDocument(await vscode.workspace.openTextDocument(uri));
		await wait(2000);
		const extension = vscode.extensions.getExtension('mmontagnana.basic-print');
		printed.push({ label: 'extension', version: extension?.packageJSON.version, path: extension?.extensionPath, vscode: vscode.version });

		for (const name of ['markdown.md', 'math.md', 'mermaid.md', 'data.csv', 'code.ts', 'notebook.ipynb', 'images/foo.png']) {
			await print(path.basename(name), 'basicprint.printFiles', { args: [file(name)], settings: { footer: 'full' } });
		}
		await print('math-source', 'basicprint.printFilesSource', { args: [file('math.md')], settings: { filePathHeading: true, footer: 'pageNumber' } });
		await print('markdown-editor-colours', 'basicprint.printFiles', { args: [file('markdown.md')], settings: { colors: 'editor' } });
		await print('folder', 'basicprint.printFilesTogether', { args: [folder], settings: { footer: 'full' } });
		await print('outside-the-workspace', 'basicprint.printFiles', { args: [vscode.Uri.file(process.env.BP_OUTSIDE)], settings: { footer: 'full' } });

		const editor = await open(file('code.ts'));
		editor.selection = new vscode.Selection(2, 0, 8, 0);
		await print('selection', 'basicprint.printSelection');
		await vscode.commands.executeCommand('git.openChange', file('changed.md'));
		await wait(3000);
		await print('diff', 'basicprint.print', { settings: { footer: 'full' } });
		await vscode.commands.executeCommand('vscode.diff', file('markdown.md'), file('math.md'), 'markdown.md ↔ math.md');
		await wait(3000);
		await print('diff-two-files', 'basicprint.print', { settings: { footer: 'full' } });

		// Which browser opens: the default one, one by name, one by its path in quotes.
		await print('open-default', 'basicprint.printFiles', { args: [file('code.ts')], browser: '' });
		await print('open-edge', 'basicprint.printFiles', { args: [file('code.ts')], browser: 'Microsoft Edge' });
		await print('open-chrome', 'basicprint.printFiles', { args: [file('code.ts')], browser: 'Google Chrome' });
		await print('open-path', 'basicprint.printFiles', { args: [file('code.ts')], browser: `"${process.env.ProgramFiles}\\Mozilla Firefox\\firefox.exe"` });
		await print('open-pdf', 'basicprint.printFiles', { args: [vscode.Uri.file(process.env.BP_PDF)], browser: '' });
	} catch (error) {
		printed.push({ label: 'stopped', error: error.stack });
	}
	fs.writeFileSync(path.join(out, 'printed.json'), JSON.stringify(printed, undefined, 2));
};
