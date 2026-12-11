import * as assert from "node:assert";

import * as vscode from "vscode";

import { detectCapabilities } from "../capabilities";
import { openWith } from "../viewFile";

suite("capabilities and Open With", () => {
	test("detectCapabilities reports openWith when explorer.openWith exists", async () => {
		assert.strictEqual(
			(await detectCapabilities()).openWith,
			(await vscode.commands.getCommands(true)).includes("explorer.openWith"),
		);
	});

	test("openWith calls explorer.openWith with the uri", async () => {
		const calls: unknown[][] = [];
		const uri = vscode.Uri.file("/tmp/x.png");
		await openWith(uri, async (...args: unknown[]) => {
			calls.push(args);
		});
		assert.deepStrictEqual(calls, [["explorer.openWith", uri]]);
	});
});
