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

/** Whether an app, by its bundle identifier, is Safari: Technology Preview included. */
export function isSafari(bundleId: string): boolean {
	return bundleId.toLowerCase().startsWith('com.apple.safari');
}

/**
 * Asks macOS, through JavaScript for Automation, which app it would open a
 * file with, and prints its bundle identifier: the live answer, a default
 * browser changed a moment ago included. LaunchServices' preferences file,
 * read directly, need not be: with it, a printout made after switching to Edge
 * was still taken for Safari's (macOS 27.2). About 0.1 s.
 */
export const OPENER_SCRIPT = `ObjC.import('AppKit');
function run(argv) {
	const app = $.NSWorkspace.sharedWorkspace.URLForApplicationToOpenURL($.NSURL.fileURLWithPath(argv[0]));
	return app.isNil() ? '' : $.NSBundle.bundleWithURL(app).bundleIdentifier.js;
}`;
