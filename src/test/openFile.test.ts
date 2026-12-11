import * as assert from "node:assert";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

import * as vscode from "vscode";

import { openFile, openWith } from "../openFile";

// A 1×1 transparent PNG.
const PNG_BYTES = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
	"base64",
);

const SVG_TEXT = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>\n';

const NOTEBOOK_TEXT = JSON.stringify({
	cells: [],
	metadata: {},
	nbformat: 4,
	nbformat_minor: 5,
});

function activeTabInput(): unknown {
	return vscode.window.tabGroups.activeTabGroup.activeTab?.input;
}

suite("openFile", () => {
	let dir: string;

	suiteSetup(async () => {
		dir = await fs.mkdtemp(path.join(os.tmpdir(), "file-navigator-open-"));
		await fs.writeFile(path.join(dir, "image.png"), PNG_BYTES);
		await fs.writeFile(path.join(dir, "image.svg"), SVG_TEXT);
		await fs.writeFile(path.join(dir, "notes.txt"), "hello\n");
		await fs.writeFile(path.join(dir, "notebook.ipynb"), NOTEBOOK_TEXT);
	});

	teardown(async () => {
		await vscode.commands.executeCommand("workbench.action.closeAllEditors");
	});

	suiteTeardown(async () => {
		await fs.rm(dir, { recursive: true, force: true });
	});

	function uriOf(name: string): vscode.Uri {
		return vscode.Uri.file(path.join(dir, name));
	}

	test("opens a PNG in the image preview", async () => {
		await openFile(uriOf("image.png"));
		const input = activeTabInput();
		assert.ok(input instanceof vscode.TabInputCustom, "expected a custom editor tab");
		assert.strictEqual(input.uri.fsPath, uriOf("image.png").fsPath);
		assert.strictEqual(input.viewType, "imagePreview.previewEditor");
	});

	test("opens an SVG in the image preview, not as text", async () => {
		await openFile(uriOf("image.svg"));
		const input = activeTabInput();
		assert.ok(input instanceof vscode.TabInputCustom, "expected a custom editor tab");
		assert.strictEqual(input.viewType, "imagePreview.previewEditor");
	});

	test("opens a notebook in the notebook editor", async () => {
		await openFile(uriOf("notebook.ipynb"));
		const input = activeTabInput();
		assert.ok(input instanceof vscode.TabInputNotebook, "expected a notebook tab");
		assert.strictEqual(input.uri.fsPath, uriOf("notebook.ipynb").fsPath);
	});

	test("opens a text file in the text editor", async () => {
		await openFile(uriOf("notes.txt"));
		const input = activeTabInput();
		assert.ok(input instanceof vscode.TabInputText, "expected a text tab");
		assert.strictEqual(input.uri.fsPath, uriOf("notes.txt").fsPath);
	});

	test("opens to the side when asked", async () => {
		await openFile(uriOf("notes.txt"));
		await openFile(uriOf("image.png"), { toSide: true });
		const groups = vscode.window.tabGroups.all;
		assert.strictEqual(groups.length, 2);
		const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
		assert.ok(input instanceof vscode.TabInputCustom);
		assert.strictEqual(vscode.window.tabGroups.activeTabGroup.viewColumn, vscode.ViewColumn.Two);
	});

	test("opens a preview tab by default, as the Explorer does", async () => {
		await openFile(uriOf("notes.txt"));
		const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
		assert.ok(tab);
		assert.strictEqual(tab.isPreview, true);
	});

	test("opens a pinned tab when preview is false", async () => {
		await openFile(uriOf("notes.txt"), { preview: false });
		const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
		assert.ok(tab);
		assert.strictEqual(tab.isPreview, false);
	});
});

suite("openWith", () => {
	test("openWith calls explorer.openWith with the uri", async () => {
		const calls: unknown[][] = [];
		const uri = vscode.Uri.file("/tmp/x.png");
		await openWith(uri, async (...args: unknown[]) => {
			calls.push(args);
		});
		assert.deepStrictEqual(calls, [["explorer.openWith", uri]]);
	});
});
