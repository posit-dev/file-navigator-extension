import * as assert from "node:assert";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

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

	test("openInViewer serves every local file through previewHtml", async () => {
		const dir = await fs.mkdtemp(path.join(os.tmpdir(), "file-navigator-viewer-"));
		await fs.writeFile(path.join(dir, "page.html"), "<h1>hi</h1>");
		await fs.writeFile(path.join(dir, "page.pdf"), "%PDF-1.4");
		const urls: unknown[] = [];
		const htmlPaths: unknown[] = [];
		const api = {
			window: {
				previewUrl: (url: vscode.Uri) => urls.push(url),
				previewHtml: (path: string) => htmlPaths.push(path),
			},
		} as unknown as PositronApi;

		// Positron's proxy serves the file over http, so it loads outside trusted folders and in a
		// browser, where a file: URL would point at the user's machine rather than the server.
		const html = vscode.Uri.file(path.join(dir, "page.html"));
		const pdf = vscode.Uri.file(path.join(dir, "page.pdf"));
		try {
			await openInViewer(html, api);
			await openInViewer(pdf, api);
			assert.deepStrictEqual(htmlPaths, [html.fsPath, pdf.fsPath]);
			assert.deepStrictEqual(urls, []);
		} finally {
			await fs.rm(dir, { recursive: true, force: true });
		}
	});

	test("openInViewer rejects a file that no longer exists", async () => {
		// Positron starts the proxy without waiting for it, so its errors never reach the caller.
		const calls: unknown[] = [];
		const api = {
			window: {
				previewUrl: (url: vscode.Uri) => calls.push(url),
				previewHtml: (p: string) => calls.push(p),
			},
		} as unknown as PositronApi;

		const gone = vscode.Uri.file(path.join(os.tmpdir(), "file-navigator-viewer-gone", "page.pdf"));
		await assert.rejects(openInViewer(gone, api));
		assert.deepStrictEqual(calls, []);
	});

	test("openInViewer refuses files the proxy can't read", async () => {
		const calls: unknown[] = [];
		const api = {
			window: {
				previewUrl: (url: vscode.Uri) => calls.push(url),
				previewHtml: (path: string) => calls.push(path),
			},
		} as unknown as PositronApi;

		const remote = vscode.Uri.parse("vscode-remote://ssh-remote+host/home/me/page.html");
		await assert.rejects(openInViewer(remote, api), /vscode-remote/);
		assert.deepStrictEqual(calls, []);
	});
});
