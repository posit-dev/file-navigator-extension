export type { DirectoryEntry, BreadcrumbSegment } from "../protocol";

export type SortColumn = "name" | "size" | "mtime";
export type SortDirection = "asc" | "desc";
export type ViewMode = "flat" | "tree";

// Menu.tsx re-exports these; they live here so modules without JSX (and their tests) can use them.
export type MenuItem = {
	id: string;
	label: string;
	shortcut?: string;
	disabled?: boolean;
	/** A checkable item: true/false shows its state; undefined is a plain item. */
	checked?: boolean;
	onSelect: () => void;
};
/** Sections are separated by a rule. */
export type MenuSection = MenuItem[];
