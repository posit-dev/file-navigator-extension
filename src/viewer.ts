import * as vscode from "vscode";

import type { PositronApi } from "./positron";
import { isHtmlFile } from "./protocol";

/**
 * Shows an HTML file in Positron's Viewer, as Positron's Explorer does: `previewHtml` has
 * Positron's proxy serve it, and the files next to it, over http. That works outside trusted
 * folders and in Positron in a browser, where a `file:` URL would name a path on the user's
 * machine. The proxy reads only local paths, so other schemes are refused. Positron starts the
 * proxy without waiting for it, so a missing file is caught here, or it would fail without a
 * message.
 */
export async function openInViewer(uri: vscode.Uri, api: PositronApi): Promise<void> {
	if (uri.scheme !== "file") {
		throw new Error(`The Viewer can't show files from '${uri.scheme}'.`);
	}
	if (!isHtmlFile(uri.path)) {
		throw new Error("The Viewer shows only HTML files.");
	}
	await vscode.workspace.fs.stat(uri);
	api.window.previewHtml(uri.fsPath);
}
