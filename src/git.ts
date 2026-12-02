import * as vscode from 'vscode';

/** One side or both of a file in a diff: `original` missing for a file added, `modified` for one deleted. */
export interface DiffFile {
	original?: vscode.Uri;
	modified?: vscode.Uri;
}

// The few parts of the built-in Git extension's API (`git.d.ts`, version 1) used here.
interface GitChange {
	readonly uri: vscode.Uri;
	readonly status: number;
}

interface GitRepository {
	readonly state: {
		readonly indexChanges: GitChange[];
		readonly workingTreeChanges: GitChange[];
	};
	diffBetween(ref1: string, ref2: string): Promise<GitChange[]>;
}

interface GitApi {
	getRepository(uri: vscode.Uri): GitRepository | null;
	toGitUri(uri: vscode.Uri, ref: string): vscode.Uri;
}

// `Status` in git.d.ts.
const ADDED = new Set([1 /* INDEX_ADDED */, 7 /* UNTRACKED */, 9 /* INTENT_TO_ADD */]);
const DELETED = new Set([2 /* INDEX_DELETED */, 6 /* DELETED */]);

/**
 * The files of a multi-file diff editor, the added and deleted ones included.
 * VS Code hands extensions only the files that have both sides (verified on
 * 1.149: the tab's input keeps a resource only with an `originalUri` and a
 * `modifiedUri`), so a new file or a deleted one never arrives. When the diff
 * is Git's, the versions compared are written in its `git:` URIs — `~` the
 * index against the working tree, `HEAD` against the index `''`, a commit's
 * parent against the commit — and Git is asked for the whole list between
 * them; what is missing is added, each file at its version. Anything else is
 * printed as it came.
 */
export async function completeFromGit(files: DiffFile[]): Promise<DiffFile[]> {
	const sample = files.find(f => f.original?.scheme === 'git' && f.modified);
	if (!sample) {
		return files;
	}
	try {
		const originalRef = gitQuery(sample.original!).ref;
		const workingTree = sample.modified!.scheme === 'file';
		const modifiedRef = workingTree ? undefined : sample.modified!.scheme === 'git' ? gitQuery(sample.modified!).ref : undefined;
		if (originalRef === undefined || (!workingTree && modifiedRef === undefined)) {
			return files;
		}
		const git = await gitApi();
		const repository = git?.getRepository(vscode.Uri.file(gitQuery(sample.original!).path ?? sample.original!.path));
		if (!git || !repository) {
			return files;
		}
		const changes = workingTree ? repository.state.workingTreeChanges
			: originalRef === 'HEAD' && modifiedRef === '' ? repository.state.indexChanges
				: await repository.diffBetween(originalRef, modifiedRef!);

		const present = new Set(files.flatMap(f => [f.original, f.modified]).filter(u => u !== undefined).map(u => filePath(u!)));
		const missing: DiffFile[] = [];
		for (const change of changes) {
			if (present.has(change.uri.fsPath)) {
				continue;
			}
			if (ADDED.has(change.status)) {
				missing.push({ modified: workingTree ? change.uri : git.toGitUri(change.uri, modifiedRef!) });
			} else if (DELETED.has(change.status)) {
				missing.push({ original: git.toGitUri(change.uri, originalRef) });
			}
		}
		// In path order, as Source Control and git list them.
		const path = (f: DiffFile) => filePath((f.modified ?? f.original)!);
		return missing.length === 0 ? files : [...files, ...missing].sort((a, b) => path(a).localeCompare(path(b)));
	} catch {
		// Git unavailable, or a ref it does not know: the files VS Code gave.
		return files;
	}
}

async function gitApi(): Promise<GitApi | undefined> {
	const extension = vscode.extensions.getExtension<{ getAPI(version: 1): GitApi }>('vscode.git');
	if (!extension) {
		return undefined;
	}
	const exports = extension.isActive ? extension.exports : await extension.activate();
	return exports.getAPI(1);
}

/** The query of a `git:` URI: the file's path on disk and the version, `{"path": ..., "ref": "HEAD"}`. */
function gitQuery(uri: vscode.Uri): { path?: string; ref?: string } {
	return JSON.parse(uri.query);
}

function filePath(uri: vscode.Uri): string {
	return uri.scheme === 'git' ? gitQuery(uri).path ?? uri.fsPath : uri.fsPath;
}
