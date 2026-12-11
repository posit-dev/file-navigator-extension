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

/** The extensions of VS Code's HTML language: Positron's Explorer offers Open in Viewer for these. */
const HTML_EXTENSIONS = [
	".html",
	".htm",
	".shtml",
	".xhtml",
	".xht",
	".mdoc",
	".jsp",
	".asp",
	".aspx",
	".jshtm",
	".volt",
	".ejs",
	".rhtml",
];

/** Whether a file name is HTML, so Open in Viewer can show it. */
export function isHtmlFile(name: string): boolean {
	const lower = name.toLowerCase();
	return HTML_EXTENSIONS.some((ext) => lower.endsWith(ext));
}
