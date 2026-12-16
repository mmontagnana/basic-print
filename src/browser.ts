/**
 * Safari prints the page poorly: seen on Safari 27.2, it leaves out the
 * footer (no `@page` margin boxes), splits Mermaid diagrams across pages and
 * leaves their headings at the foot of one, numbers every equation (1) and
 * cuts formulas wider than the page. So when it is the browser macOS opens
 * pages with, and `basicprint.browserPath` is empty, the page goes to a
 * Chromium-based browser if one is installed: these, in this order, by bundle
 * identifier, as `open -b` takes them.
 */
export const CHROMIUM_BROWSERS: { id: string; name: string }[] = [
	{ id: 'com.google.Chrome', name: 'Google Chrome' },
	{ id: 'com.microsoft.edgemac', name: 'Microsoft Edge' },
	{ id: 'com.brave.Browser', name: 'Brave' },
	{ id: 'company.thebrowser.Browser', name: 'Arc' },
	{ id: 'company.thebrowser.dia', name: 'Dia' },
	{ id: 'com.vivaldi.Vivaldi', name: 'Vivaldi' },
	{ id: 'com.operasoftware.Opera', name: 'Opera' },
	{ id: 'ai.perplexity.comet', name: 'Comet' },
	{ id: 'org.chromium.Chromium', name: 'Chromium' },
];

interface Handler {
	LSHandlerContentType?: string;
	LSHandlerURLScheme?: string;
	LSHandlerRoleAll?: string;
	LSHandlerRoleViewer?: string;
}

/**
 * Whether Safari opens web pages, by the handlers of LaunchServices'
 * preferences (`com.apple.launchservices.secure.plist`, as JSON): the one for
 * HTML files, which is what is opened, else the one for `https`. With neither,
 * macOS has never been told otherwise, and Safari it is. Safari Technology
 * Preview counts as Safari.
 */
export function safariOpensPages(preferences: unknown): boolean {
	const handlers = (preferences as { LSHandlers?: Handler[] } | undefined)?.LSHandlers ?? [];
	const app = (find: (handler: Handler) => boolean) => {
		const handler = handlers.find(find);
		return handler?.LSHandlerRoleAll ?? handler?.LSHandlerRoleViewer;
	};
	const opener = app(handler => handler.LSHandlerContentType === 'public.html')
		?? app(handler => handler.LSHandlerURLScheme === 'https');
	return opener === undefined || opener.toLowerCase().startsWith('com.apple.safari');
}
