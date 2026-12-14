import * as vscode from "vscode";

import { getPositronApi } from "./positron";
import type { Capabilities } from "./protocol";

/**
 * What this host can do, so the menus offer only what works. It never rejects: the answer goes
 * with the first folder, so a failure would leave the view empty. If the commands can't be listed
 * (as while the host starts), Open With… is left out.
 */
export async function detectCapabilities(
	getCommands: () => Thenable<string[]> = () => vscode.commands.getCommands(true),
): Promise<Capabilities> {
	const commands = await Promise.resolve(getCommands()).catch((): string[] => []);
	return {
		openWith: commands.includes("explorer.openWith"),
		viewer: getPositronApi() !== undefined,
		// Filled in by later work.
		download: false,
		clipboard: false,
	};
}
