import * as vscode from "vscode";

type Exec = (command: string, ...args: unknown[]) => PromiseLike<unknown>;

/** Opens VS Code's "Open With…" picker for the file, as the Explorer's menu does. */
export async function openWith(
	uri: vscode.Uri,
	exec: Exec = vscode.commands.executeCommand,
): Promise<void> {
	await exec("explorer.openWith", uri);
}
