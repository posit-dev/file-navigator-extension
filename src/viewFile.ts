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
 * Shows the file in Positron's Viewer. A local HTML file goes through `previewHtml`, which serves
 * it with the files it links to; anything else is previewed by its URI.
 */
export async function openInViewer(uri: vscode.Uri, api: PositronApi): Promise<void> {
	if (uri.scheme === "file" && /\.html?$/i.test(uri.path)) {
		api.window.previewHtml(uri.fsPath);
	} else {
		api.window.previewUrl(uri);
	}
}
