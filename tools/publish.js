// Publishes the packages given to the Marketplace, from GitHub Actions
// (publish.yml), one at a time: each is waited for until the Marketplace has
// verified it and shows it, since a package sent while another is being
// verified may be refused (2026-12-21), and vsce 4.1 can say "Published" for
// an upload that failed (microsoft/vscode-vsce#1354). A package already there
// is passed over, so a run that failed halfway can be run again.
//
//   node tools/publish.js basic-print-darwin-arm64-1.2.3.vsix ...

const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const { version, name, publisher } = require(path.join(root, 'package.json'));
const vsce = path.join(root, 'node_modules/@vscode/vsce/vsce');

const VALIDATED = 1;
const POLL_MS = 20 * 1000;
const WAIT_MS = 20 * 60 * 1000;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function isPublic(target) {
	try {
		const shown = execFileSync(process.execPath, [vsce, 'show', `${publisher}.${name}`, '--json'], { encoding: 'utf8', maxBuffer: 1e8 });
		return JSON.parse(shown).versions.some(v => v.version === version && v.targetPlatform === target && v.flags & VALIDATED);
	} catch (error) {
		console.log(`The Marketplace did not answer: ${error.message.split('\n')[0]}`);
		return false;
	}
}

async function publish(file) {
	const target = path.basename(file).match(new RegExp(`^${name}-(.+)-${version.replace(/\./g, '\\.')}\\.vsix$`))?.[1];
	if (!target) {
		throw new Error(`${file} is not a package of ${name} ${version}.`);
	}
	if (isPublic(target)) {
		console.log(`${version} for ${target} is already on the Marketplace.`);
		return;
	}
	execFileSync(process.execPath, [vsce, 'publish', '--oidc', '--skip-duplicate', '--packagePath', file], { stdio: 'inherit' });
	for (const end = Date.now() + WAIT_MS; Date.now() < end;) {
		await sleep(POLL_MS);
		if (isPublic(target)) {
			console.log(`${version} for ${target} is on the Marketplace.`);
			return;
		}
		console.log(`Waiting for the Marketplace to verify ${version} for ${target}…`);
	}
	throw new Error(`${version} for ${target} is not on the Marketplace after ${WAIT_MS / 60000} minutes: see the publisher's page, then run this job again.`);
}

(async () => {
	const files = process.argv.slice(2);
	if (files.length === 0) {
		throw new Error('No packages given.');
	}
	for (const file of files) {
		await publish(file);
	}
})().catch(error => {
	console.error(error.message);
	process.exit(1);
});
