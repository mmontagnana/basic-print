import { escapeHtml } from './html';

/**
 * A picture printed on its own: fitted to the page, never enlarged, under the
 * file's heading and over the footer, as any other printout.
 */
export function imageBody(src: string, alt: string): string {
	return `<figure class="basicprint-image"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"></figure>`;
}

/**
 * Whether a picture prints larger on landscape paper than on portrait, for the
 * scripts of the page: its size is known only once it has loaded. The page
 * inside the dialog's default margins, A4 or Letter alike, is taken as about
 * 720 by 1000 px, less 60 px of heading: a picture that fits portrait stays
 * upright, at its own size, and one nearly square stays upright too, landscape
 * paper having less height to give it. An SVG with no size of its own stays
 * upright.
 */
export const PRINTS_LARGER_TURNED = `const printsLargerTurned = img => {
	const scale = (width, height) => Math.min(1, width / img.naturalWidth, (height - 60) / img.naturalHeight);
	return img.naturalWidth > 0 && img.naturalHeight > 0 && scale(1000, 720) > scale(720, 1000);
};`;

/**
 * Turns the paper for such a picture, as for a wide CSV table, with a
 * stylesheet added before the print dialog, which `basicprintReady` holds
 * back. For a picture printed alone; among other files, see together.ts.
 */
export const IMAGE_SCRIPT = `<script>
window.basicprintReady = new Promise(resolve => addEventListener('load', resolve)).then(() => {
	${PRINTS_LARGER_TURNED}
	const img = document.querySelector('figure.basicprint-image img');
	if (img && printsLargerTurned(img)) {
		document.head.insertAdjacentHTML('beforeend', '<style>@page { size: landscape; }</style>');
	}
});
</script>`;
