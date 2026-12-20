// Writes ThirdPartyNotices.txt: the licences of Mermaid, which media/ ships
// as one bundle, and of the packages it depends on. Run it after updating
// Mermaid. Type packages (@types/*) are left out: they hold no code.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const packages = new Map();

function resolve(from, name) {
	for (let dir = from; ; dir = path.dirname(dir)) {
		const candidate = path.join(dir, 'node_modules', name);
		if (fs.existsSync(path.join(candidate, 'package.json'))) {
			return candidate;
		}
		if (dir === path.dirname(dir)) {
			throw new Error(`${name} not found from ${from}`);
		}
	}
}

function walk(dir) {
	const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
	const key = `${manifest.name}@${manifest.version}`;
	if (packages.has(key)) {
		return;
	}
	packages.set(key, { dir, manifest });
	for (const dependency of Object.keys(manifest.dependencies ?? {})) {
		walk(resolve(dir, dependency));
	}
}

function licenceText(dir) {
	const file = fs.readdirSync(dir).find(f => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
	return file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : undefined;
}

walk(path.join(root, 'node_modules/mermaid'));

const entries = [...packages.values()]
	.filter(({ manifest }) => !manifest.name.startsWith('@types/'))
	.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name) || a.manifest.version.localeCompare(b.manifest.version));

let out = `Basic Print ships Mermaid (media/mermaid.min.js), a bundle that includes code
from the packages Mermaid depends on. Their licences follow.
`;
for (const { dir, manifest } of entries) {
	const licence = manifest.license ?? manifest.licenses?.map(l => l.type).join(' OR ') ?? 'see below';
	const text = licenceText(dir);
	out += `\n${'='.repeat(78)}\n${manifest.name} ${manifest.version} (${licence})\n`;
	if (manifest.homepage || manifest.repository) {
		out += `${manifest.homepage ?? manifest.repository.url ?? manifest.repository}\n`;
	}
	out += `${'='.repeat(78)}\n\n${text ?? `No licence file in the package; its manifest says ${licence}.`}\n`;
}
fs.writeFileSync(path.join(root, 'ThirdPartyNotices.txt'), out);
console.log(`${entries.length} packages`);
