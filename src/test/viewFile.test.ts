import * as assert from "node:assert";

import * as vscode from "vscode";

import { detectCapabilities } from "../capabilities";
import type { PositronApi } from "../positron";
import { openInViewer, openWith } from "../viewFile";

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

	test("viewer capability is false outside Positron", async () => {
		assert.strictEqual((await detectCapabilities()).viewer, false);
	});

	test("openInViewer previews the file uri", async () => {
		const urls: unknown[] = [];
		const htmlPaths: unknown[] = [];
		const api = {
			window: {
				previewUrl: (url: vscode.Uri) => urls.push(url),
				previewHtml: (path: string) => htmlPaths.push(path),
			},
		} as unknown as PositronApi;

		const pdf = vscode.Uri.file("/tmp/viewer/page.pdf");
		await openInViewer(pdf, api);
		assert.deepStrictEqual(urls, [pdf]);
		assert.deepStrictEqual(htmlPaths, []);

		// A local HTML file goes through previewHtml, which serves it with its relative resources.
		const html = vscode.Uri.file("/tmp/viewer/page.html");
		await openInViewer(html, api);
		assert.deepStrictEqual(htmlPaths, [html.fsPath]);
		assert.deepStrictEqual(urls, [pdf]);
	});
});
