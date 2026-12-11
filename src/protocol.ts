export type DirectoryEntry = {
	name: string;
	uri: string;
	kind: "file" | "directory" | "unknown";
	isSymbolicLink: boolean;
	size: number | null;
	mtime: number | null;
};

/** One folder of the path, from the root (labeled `/`) down to the current folder. */
export type BreadcrumbSegment = {
	label: string;
	uri: string;
	/** The user's home folder (labeled `~`). */
	isHome?: boolean;
};

/** An operation on one entry, done by the backend (`fileAction` message). */
export type FileAction =
	| "reveal"
	| "openTerminal"
	| "findInFolder"
	| "copyPath"
	| "copyRelativePath"
	| "copyName"
	| "duplicate"
	| "delete"
	| "openWith"
	| "openInViewer";

export const FILE_ACTIONS: readonly FileAction[] = [
	"reveal",
	"openTerminal",
	"findInFolder",
	"copyPath",
	"copyRelativePath",
	"copyName",
	"duplicate",
	"delete",
	"openWith",
	"openInViewer",
];

/** What the host can do; the menus offer only what works. */
export type Capabilities = {
	openWith: boolean;
	viewer: boolean;
	download: boolean;
	clipboard: boolean;
};

/**
 * HTML files, for Open in Viewer. Positron's Explorer offers it for every extension of VS Code's
 * HTML language (`.xhtml`, `.aspx`, `.ejs`, …); this starts with the common two.
 */
const HTML_EXTENSIONS = [".html", ".htm"];

/** Whether a file name is HTML, so Open in Viewer can show it. */
export function isHtmlFile(name: string): boolean {
	const lower = name.toLowerCase();
	return HTML_EXTENSIONS.some((ext) => lower.endsWith(ext));
}
