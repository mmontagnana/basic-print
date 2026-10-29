// Copies Mermaid from node_modules into media/, where the packaged extension
// can reach it: vsce leaves devDependencies out of the .vsix.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
fs.copyFileSync(path.join(root, 'node_modules/mermaid/dist/mermaid.min.js'), path.join(root, 'media/mermaid.min.js'));
