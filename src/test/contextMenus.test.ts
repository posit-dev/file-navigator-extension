import * as assert from "node:assert";

import {
	entryMenu,
	folderMenu,
	type MenuCommands,
	shortcutCommand,
} from "../frontend/contextMenus";
import type { DirectoryEntry } from "../protocol";

function commands(canReveal: boolean): MenuCommands {
	const noop = () => {};
	return {
		mode: "flat",
		canReveal,
		open: noop,
		navigate: noop,
		run: noop,
		rename: noop,
		create: noop,
		refresh: noop,
	};
}

function entry(kind: DirectoryEntry["kind"]): DirectoryEntry {
	return {
		name: "a",
		uri: "file:///root/a",
		kind,
		isSymbolicLink: false,
		size: null,
		mtime: null,
	};
}

const ids = (sections: { id: string }[][]) => sections.flat().map((item) => item.id);

// The reveal shortcut differs by OS (read from the user agent), so try both; only one can match.
const revealKeys = [
	{ key: "r", code: "KeyR", metaKey: true, ctrlKey: false, altKey: true, shiftKey: false },
	{ key: "R", code: "KeyR", metaKey: false, ctrlKey: false, altKey: true, shiftKey: true },
];

suite("contextMenus", () => {
	for (const kind of ["file", "directory"] as const) {
		test(`the ${kind} menu offers reveal only when it's available`, () => {
			assert.ok(ids(entryMenu(entry(kind), commands(true))).includes("reveal"));
			assert.ok(!ids(entryMenu(entry(kind), commands(false))).includes("reveal"));
		});
	}

	test("the folder menu offers reveal only when it's available", () => {
		assert.ok(ids(folderMenu("file:///root", commands(true))).includes("reveal"));
		assert.ok(!ids(folderMenu("file:///root", commands(false))).includes("reveal"));
	});

	test("the reveal shortcut works only when reveal is available", () => {
		const available = revealKeys.map((e) => shortcutCommand(e, true));
		assert.ok(available.includes("reveal"));
		const unavailable = revealKeys.map((e) => shortcutCommand(e, false));
		assert.ok(!unavailable.includes("reveal"));
	});
});
