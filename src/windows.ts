import * as path from 'path';

/**
 * What Windows does its own way: where browsers are installed, the drive
 * letter in a path or a URL, and the region dates follow. On macOS none of it
 * finds anything to do.
 */

/**
 * The browsers `basicprint.browserPath` can name, by the names people know
 * them by, macOS's application names included: the setting travels with
 * Settings Sync between a Mac and a PC. Each with its program, under one of
 * the folders `browserProgram` looks in.
 */
const BROWSERS: { names: string[]; program: string }[] = [
	{ names: ['google chrome', 'chrome'], program: 'Google\\Chrome\\Application\\chrome.exe' },
	{ names: ['microsoft edge', 'edge', 'msedge'], program: 'Microsoft\\Edge\\Application\\msedge.exe' },
	{ names: ['firefox', 'mozilla firefox'], program: 'Mozilla Firefox\\firefox.exe' },
	{ names: ['brave browser', 'brave'], program: 'BraveSoftware\\Brave-Browser\\Application\\brave.exe' },
	{ names: ['vivaldi'], program: 'Vivaldi\\Application\\vivaldi.exe' },
	{ names: ['opera'], program: 'Programs\\Opera\\opera.exe' },
	{ names: ['chromium'], program: 'Chromium\\Application\\chrome.exe' },
];

/**
 * The program `basicprint.browserPath` stands for: a path as it is, less the
 * quotes Explorer's "Copy as path" puts around it, or a browser by name, for
 * every user of the PC or for this one. Undefined when it is not there.
 */
export function browserProgram(
	browserPath: string,
	env: Record<string, string | undefined>,
	exists: (file: string) => boolean,
): string | undefined {
	const wanted = browserPath.trim().replace(/^"(.*)"$/, '$1');
	if (path.win32.isAbsolute(wanted)) {
		return exists(wanted) ? wanted : undefined;
	}
	const name = wanted.toLowerCase().replace(/\.exe$/, '');
	const program = BROWSERS.find(browser => browser.names.includes(name))?.program;
	return program && [env['ProgramFiles'], env['ProgramFiles(x86)'], env['LOCALAPPDATA']]
		.filter(folder => folder !== undefined)
		.map(folder => path.win32.join(folder!, program))
		.find(exists);
}

/**
 * A `file:` URL as browsers write it, `file:///C:/docs/`: VS Code's
 * `Uri.toString()` gives `file:///c%3A/docs/`, whose drive is not one to a URL
 * parser, and a picture at `/images/a.png` would lose it.
 */
export function plainDrive(url: string): string {
	return url.replace(/^file:\/\/\/([a-z])%3A(?=\/|$)/i, (_, drive: string) => `file:///${drive.toUpperCase()}:`);
}

/** A path with its drive in a capital, as Windows shows it: VS Code gives extensions `c:\docs`. */
export function capitalDrive(file: string): string {
	return file.replace(/^[a-z](?=:[\\/])/, drive => drive.toUpperCase());
}

/**
 * The regional format, `it-IT`, in what `reg query` prints of the value
 * `LocaleName`: a line of name, type and value. Less the sort order that may
 * follow it, `de-DE_phoneb`.
 */
export function localeOfRegistry(stdout: string): string | undefined {
	return /\sLocaleName\s+REG_SZ\s+([\w-]+?)(?:_\w+)?\s*$/m.exec(stdout)?.[1];
}
