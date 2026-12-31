// Prints the notes of a GitHub Release: package.json's version's entry in
// CHANGELOG.md, and a line on installing. Fails when the entry is missing.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const { version, name, publisher } = require(path.join(root, 'package.json'));
const sections = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').split(/^## /m);
const section = sections.find(s => s.split('\n', 1)[0].trim() === version);
const entry = section?.slice(section.indexOf('\n')).trim();
if (!entry) {
	console.error(`CHANGELOG.md has no entry for ${version}.`);
	process.exit(1);
}
console.log(`${entry}

Install it from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=${publisher}.${name}), or download the package for your computer below, \`darwin-arm64\` for a Mac with Apple silicon, \`darwin-x64\` for one with Intel, \`win32-x64\` for Windows, \`win32-arm64\` for Windows on ARM, and choose **Extensions: Install from VSIX…** in VS Code. Every change is in the [changelog](https://github.com/mmontagnana/basic-print/blob/main/CHANGELOG.md).`);
