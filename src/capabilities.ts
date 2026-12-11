import * as vscode from "vscode";

import { getPositronApi } from "./positron";
import type { Capabilities } from "./protocol";

/** What this host can do, so the menus offer only what works. */
export async function detectCapabilities(): Promise<Capabilities> {
	const commands = await vscode.commands.getCommands(true);
	return {
		openWith: commands.includes("explorer.openWith"),
		viewer: getPositronApi() !== undefined,
		// Filled in by later work.
		download: false,
		clipboard: false,
	};
}
