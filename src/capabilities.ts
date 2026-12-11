import * as vscode from "vscode";

import type { Capabilities } from "./protocol";

/** What this host can do, so the menus offer only what works. */
export async function detectCapabilities(): Promise<Capabilities> {
	const commands = await vscode.commands.getCommands(true);
	return {
		openWith: commands.includes("explorer.openWith"),
		// Filled in by later work.
		viewer: false,
		download: false,
		clipboard: false,
	};
}
