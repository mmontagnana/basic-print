import { escapeHtml } from './html';

/**
 * A picture printed on its own: fitted to the page, never enlarged, under the
 * file's heading and over the footer, as any other printout.
 */
export function imageBody(src: string, alt: string): string {
	return `<figure class="basicprint-image"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"></figure>`;
}

/**
 * Turns the paper for a picture wider than tall that portrait paper would
 * shrink, as for a wide CSV table: its size is known only once it has loaded,
 * so a stylesheet is added then, before the print dialog, which
 * `basicprintReady` holds back. Portrait A4 or Letter is about 700 px wide
 * inside the dialog's default margins: a picture narrower prints whole as it
 * is, upright. An SVG with no size of its own stays upright too.
 */
export const IMAGE_SCRIPT = `<script>
window.basicprintReady = new Promise(resolve => addEventListener('load', resolve)).then(() => {
	const img = document.querySelector('figure.basicprint-image img');
	if (img && img.naturalWidth > img.naturalHeight && img.naturalWidth > 700) {
		document.head.insertAdjacentHTML('beforeend', '<style>@page { size: landscape; }</style>');
	}
});
</script>`;
