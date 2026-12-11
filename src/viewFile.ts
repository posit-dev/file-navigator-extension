import * as vscode from "vscode";

import type { PositronApi } from "./positron";

type Exec = (command: string, ...args: unknown[]) => PromiseLike<unknown>;

/** Opens VS Code's "Open With…" picker for the file, as the Explorer's menu does. */
export async function openWith(
	uri: vscode.Uri,
	exec: Exec = vscode.commands.executeCommand,
): Promise<void> {
	await exec("explorer.openWith", uri);
}

/**
 * Shows the file in Positron's Viewer. Every file goes through `previewHtml`: Positron's proxy
 * serves it, and the files next to it, over http. A `file:` URL through `previewUrl` would fail in
 * the Viewer's browser outside trusted folders, and in Positron in a browser, where it names a
 * path on the user's machine instead of the server's. The proxy reads only local paths, so other
 * schemes are refused. Positron starts the proxy without waiting for it, so a missing file is
 * caught here, or it would fail without a message.
 */
export async function openInViewer(uri: vscode.Uri, api: PositronApi): Promise<void> {
	if (uri.scheme !== "file") {
		throw new Error(`The Viewer can't show files from '${uri.scheme}'.`);
	}
	await vscode.workspace.fs.stat(uri);
	api.window.previewHtml(uri.fsPath);
}
