// Run by pictures.sh as the tests of an Extension Development Host: prints
// each picture's document, then lets VS Code close.
const vscode = require('vscode');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

exports.run = async function () {
	const folder = vscode.workspace.workspaceFolders[0].uri;
	const open = async file => vscode.window.showTextDocument(await vscode.workspace.openTextDocument(vscode.Uri.joinPath(folder, file)));
	const print = async command => {
		try {
			await vscode.commands.executeCommand(command);
		} catch (error) {
			console.log(command, error.message);
		}
		await wait(2000);
	};
	await wait(3000);
	await open('order-pipeline.md');
	await print('basicprint.print');
	await open('orders.csv');
	await print('basicprint.print');
	const editor = await open('src/diff.ts');
	// Lines 257–299, the function myers().
	editor.selection = new vscode.Selection(256, 0, 298, editor.document.lineAt(298).text.length);
	await print('basicprint.printSelection');
	await vscode.commands.executeCommand('vscode.diff', vscode.Uri.file(process.env.BP_OLD),
		vscode.Uri.joinPath(folder, 'src/open.ts'), 'open.ts (0.19.0 ↔ 0.19.1)');
	await wait(2000);
	await print('basicprint.print');
};
