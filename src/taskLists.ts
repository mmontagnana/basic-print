/**
 * Task lists, `- [ ]` and `- [x]`, as tick boxes. VS Code's renderer leaves
 * them as text (1.151), and so does its preview; the boxes many see there come
 * from Markdown All in One. As with the alerts, the printout draws them itself,
 * with the same markup that extension writes, for the stylesheet to know one
 * kind only: where it is installed no marker is left to find. Not `disabled`,
 * which browsers draw in a pale grey.
 */

// At the start of an item, in its first paragraph when the list is a loose
// one, and with a blank after it, as GitHub wants it: `[x](url)` is a link.
const MARKER = /(<li\b[^>]*>(?:\s*<p\b[^>]*>)?)\[([ xX])\](?=\s)/g;

export function transformTaskLists(html: string): string {
	return html.replace(MARKER, (_, start: string, mark: string) =>
		`${start}<input class="task-list-item-checkbox"${mark === ' ' ? '' : ' checked=""'} type="checkbox">`);
}
