import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { transformTaskLists } from '../taskLists';

const LI = '<li data-line="112" class="code-line" dir="auto">';
const P = '<p data-line="112" class="code-line" dir="auto">';
const box = (checked: boolean) => `<input class="task-list-item-checkbox"${checked ? ' checked=""' : ''} disabled="" type="checkbox">`;

test('draws the box of an item, ticked or not, in a tight list and in a loose one', () => {
	assert.equal(transformTaskLists(`${LI}[x] Done</li>\n${LI}[ ] To do</li>`), `${LI}${box(true)} Done</li>\n${LI}${box(false)} To do</li>`);
	assert.equal(transformTaskLists(`${LI}\n${P}[X] Done</p>`), `${LI}\n${P}${box(true)} Done</p>`);
});

test('leaves alone what is no task: elsewhere in the text, a link, no blank after it', () => {
	for (const html of [`${P}[x] text</p>`, `${LI}see [x] there</li>`, `${LI}<a href="u">x</a></li>`, `${LI}[x]y</li>`, `${LI}[-] z</li>`,
		`${LI}${box(true)} Done</li>`, '<pre><code>&lt;li&gt;[x] a</code></pre>']) {
		assert.equal(transformTaskLists(html), html);
	}
});
