import * as vscode from "vscode";

export interface OpenFileOptions {
	toSide?: boolean;
	preview?: boolean;
}

// `vscode.open` picks the editor from file associations, as the Explorer does: the image
// preview, the notebook editor, custom editors, or the text editor.
export async function openFile(uri: vscode.Uri, options: OpenFileOptions = {}): Promise<void> {
	const showOptions: vscode.TextDocumentShowOptions = {};
	if (options.toSide) showOptions.viewColumn = vscode.ViewColumn.Beside;
	if (options.preview !== undefined) showOptions.preview = options.preview;
	await vscode.commands.executeCommand("vscode.open", uri, showOptions);
}

type Exec = (command: string, ...args: unknown[]) => PromiseLike<unknown>;

/** Opens VS Code's "Open With…" picker for the file, as the Explorer's menu does. */
export async function openWith(
	uri: vscode.Uri,
	exec: Exec = vscode.commands.executeCommand,
): Promise<void> {
	await exec("explorer.openWith", uri);
}
