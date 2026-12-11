# File Navigator

A VS Code / Positron extension that provides a directory browser in a sidebar webview, drawn with `@pierre/trees`. Two modes, toggled in the toolbar: a flat list of one directory, or a tree rooted at the current directory whose folders load on expand. Not constrained to the workspace; can browse anywhere on the filesystem — in tree mode, "up" moves the root to its parent.

## Structure

```
file-navigator-extension/
├── esbuild.ts              # Build: two contexts (Node extension + browser webview)
├── thirdPartyNotices.ts    # Production build writes ThirdPartyNotices.txt from the bundled packages
├── tailwind.config.ts
├── tsconfig.json            # Composite: references server + client tsconfigs
├── tsconfig.server.json     # Backend (extension host, Node)
├── tsconfig.client.json     # Frontend (webview, React + JSX)
├── tsconfig.test.json       # Tests (CommonJS, compiled to out/; also compiles the frontend modules they import)
├── .vscode-test.mjs         # @vscode/test-cli config: which compiled tests to run, Mocha options
├── .github/workflows/ci.yml # CI: package job (types, lint, build, .vsix) and test job
├── .github/workflows/publish.yml # On a published GitHub release: package, publish to Open VSX (OPEN_VSX_TOKEN secret), attach the .vsix
├── README.md                # For users: shown on the Open VSX page and packaged in the .vsix
├── CONTRIBUTING.md          # For developers: building, testing, packaging, architecture overview
├── CHANGELOG.md             # Release notes, shown on the Open VSX page and packaged in the .vsix
├── images/
│   ├── icon.svg             # Activity bar icon (Lucide folder-up)
│   ├── icon-marketplace.svg # Source for icon.png: the same glyph in Posit Blue
│   └── icon.png             # Marketplace icon (256×256): rsvg-convert -w 256 -h 256 images/icon-marketplace.svg -o images/icon.png
└── src/
    ├── extension.ts         # Backend: WebviewViewProvider, message handling, file watcher, file operations
    ├── openFile.ts          # Opens a file with `vscode.open`, so it gets the same editor as in the Explorer; openWith runs the Explorer's Open With… picker
    ├── capabilities.ts      # detectCapabilities(): what the host offers (Open With…, Positron's Viewer), sent in initialDirectory
    ├── viewer.ts            # openInViewer: shows an HTML file in Positron's Viewer through Positron's proxy
    ├── positron.ts          # getPositronApi(): the Positron API through the injected global, or undefined in VS Code
    ├── protocol.ts          # Types shared by backend and frontend (DirectoryEntry, BreadcrumbSegment, FileAction)
    ├── test/
    │   ├── extension.test.ts # Integration tests (Mocha TDD UI, run inside VS Code)
    │   ├── openFile.test.ts # Integration tests: images, SVG, and notebooks open in their own editors; Open With…
    │   ├── viewer.test.ts   # Integration tests: capabilities, Open in Viewer (stub Positron API)
    │   ├── treeLayout.test.ts # Unit tests for layoutTree (sorting, nesting, hidden files)
    │   └── format.test.ts   # Unit tests for size and date formatting
    └── frontend/
        ├── main.tsx         # React entry point
        ├── App.tsx          # Root component: state, view mode, message dispatch, saved webview state
        ├── DirectoryView.tsx # Trees model: rows, expansion, focus, inline rename/create, shortcuts, menus
        ├── columns.tsx      # Column layout (useColumnLayout), header with resize handles, columnMenuItems
        ├── contextMenus.ts  # Entry, empty-space, and toolbar "…" (viewMenu) menus; shortcutCommand() maps keys to commands
        ├── Menu.tsx         # VS Code-style context menu (portaled, keyboard nav, type-ahead, checkable items)
        ├── format.ts        # ISO local dates; sizes split into number and unit
        ├── treeLayout.ts    # Pure: entries + loaded folders → sorted tree paths (foldersFirst, showHidden options)
        ├── Breadcrumb.tsx   # Path bar: current folder as a title, dimmed parent if it fits, ancestor menu
        ├── FilterInput.tsx  # Client-side filter
        ├── ToolbarButton.tsx # Icon button; useTooltip() gives it (and the toggle) a themed, viewport-clamped tooltip
        ├── ViewModeToggle.tsx # Segmented List | Tree toggle: radiogroup with roving tabindex
        ├── types.ts         # Frontend types (SortColumn, ViewMode), re-exports protocol types
        ├── styles.css       # Tailwind entry + VS Code theme variable mappings
        └── css.d.ts         # TypeScript declaration for CSS imports
```

## Commands

- Build: `npm run build`
- Watch: `npm run watch`
- Type check: `npm run check-types`
- Lint: `npm run lint`
- Test: `npm test` (builds, compiles `src/test` to `out/` with `tsconfig.test.json`, then runs `.vscode-test.mjs`; downloads VS Code into `.vscode-test/` on first run)
- Package: `npm run package`

CI (`.github/workflows/ci.yml`) runs on pushes to `main` and on pull requests: one job runs `npm run package`, fails if the regenerated `ThirdPartyNotices.txt` differs from the committed one, and uploads the `.vsix`; the other runs `npm test` under `xvfb-run`. Publishing a GitHub release tagged `v<version>` (it must match `package.json`) runs `.github/workflows/publish.yml`, which publishes to Open VSX; see the Releasing section of CONTRIBUTING.md.

[CONTRIBUTING.md](CONTRIBUTING.md) has the developer guide: how to try the extension in Positron, packaging, `ThirdPartyNotices.txt`, and bundling in another product. Keep README.md for users; developer content goes in CONTRIBUTING.md.

## Architecture

### Backend (`extension.ts`)

The backend is authoritative for all navigation logic. The frontend never parses, joins, or computes URIs — it only renders what the backend sends and posts back URIs it received.

- Registers a `WebviewViewProvider` for `file-navigator.directoryView`
- Reads directories via `vscode.workspace.fs.readDirectory()` + `stat()` for size/mtime
- Computes entry URIs, parent URI, and breadcrumb segments (the user's home folder is labeled `~`)
- Validates all incoming messages before processing, including every file name; builds target URIs itself
- Opens files with `vscode.open` (in `openFile.ts`), never `showTextDocument`, so images, notebooks, and custom editors open as they do from the Explorer
- File operations: rename via `WorkspaceEdit.renameFile` (open editors follow); create opens new files; delete confirms, uses the Trash, and asks again before deleting permanently if that fails. After each mutation it posts `directoryChanged` for the parent folder, even on failure (that reverts a rename the list already showed)
- Watches the current directory, plus the folders expanded in the tree (`watchDirectories`), each with `RelativePattern(uri, "*")` (create/delete events only, 300ms debounce, tolerates watcher creation failures)
- Backend state (`currentUri`, root watcher) updates only after a successful read
- `readChildren` (tree folder loads) is never discarded as stale, unlike `readDirectory`; several can be in flight

### Frontend (React webview)

The frontend is a pure renderer. It receives fully-formed data from the backend and sends back URIs the backend gave it.

- **Rows**: tree paths are relative to the current directory (`name`, `dir/`, `dir/name`), rebuilt from scratch on each change with `resetPaths` (it keeps scroll position). A rebuild waits while a rename input exists (`rebuildDeferred`), so a watcher refresh can't wipe it.
- **Columns**: rows draw Size and Modified as 4 decoration parts (size number, unit, date, time), styled by `COLUMN_ROW_CSS` and sized by CSS variables from `useColumnLayout`. As the panel narrows the time hides first, then Size, then Modified, keeping names ≥120px. Header handles resize (double-click resets, arrows step 8px); Modified snaps to its date-only/date+time widths. Right-click the header (or the columns button shown when columns are auto-hidden) for the column menu; its items come from `columnMenuItems(settings, onChange)`, a pure function (text widths are measured once at module level) also used by the "…" menu, so the two can't drift. Column settings, view mode, Folders First, and Show Hidden persist via `vscode.setState` (read once on startup).
- **Toolbar**: `[Up] [Home]  path bar  [List|Tree] [Refresh] […]`. The "…" (More Actions) menu, built by `viewMenu`, has four unheaded sections: View as List / Tree; the column items; Folders First and Show Hidden Files; Collapse All Folders (tree mode only, through `DirectoryViewHandle.collapseAll()` on `DirectoryView`'s `ref`, which also forgets remembered expansions outside the view). Opened from the keyboard it focuses its first item; on close focus returns to the button.
- **Menus**: `Menu.tsx` marks itself `data-file-tree-context-menu-root` so the tree treats clicks in it as inside its menu. Entry menu, empty-space folder menu, column menu, the "…" menu, and the path bar's ancestor menu all use it. Menus are flat, with no submenus: a webview menu can't draw past the panel's edge.
- **Folder icons**: in list mode the tree's chevron is remapped to an `fn-folder` sprite symbol (`model.setIcons` on mode change, since the tree's options are fixed at creation); a rule in `unsafeCSS` keeps it from rotating like a collapsed chevron.
- **Rename / create**: the tree's `startRenaming(path, { removeIfCanceled })` on a placeholder row; the result is focused via `pendingFocus` by tree path. A new file's parent in tree mode is found through tree paths, never by slicing URIs.
- **Path bar**: shows the current folder in bold, with the path to it dimmed in front (`~/projects / app`): from home when under it (segments flagged `isHome`), else from `/`. If that doesn't fit, just the parent; then nothing. Each dimmed folder is clickable. Clicking the title opens a menu of every ancestor (current checked). Labels come straight from the backend's breadcrumbs.
- **Tree mode**: loaded folder contents are kept by URI (`loadedFolders`); expanded folders are tracked by URI, so they survive moving the root. Moving the root up keeps the old root's listing as a loaded, expanded folder. Click toggles a folder; double-click makes it the root.
- **Sorting**: directories sort first unless Folders First is off; within each group (and within each folder in the tree), sortable by name, size, or modified date via column headers (the only sort control)
- **Hidden files**: with Show Hidden Files off, `layoutTree` drops dot-prefixed names at every level (frontend-only; the Windows hidden attribute is ignored)
- **Filtering**: the tree's own search (`hide-non-matches`) over loaded entries that are shown (hidden ones are excluded when Show Hidden is off)
- **Keyboard nav**: the tree's (arrows, type-ahead); Enter on a row is a click; Backspace goes up. Focus follows the same entry across rebuilds. Shortcuts (OS-specific, shown in menus): F2 rename, ⌘⌫/Delete, ⌥⌘C copy path, ⌥⇧⌘C copy relative path, ⌥⌘R reveal, Ctrl+Enter open to the side.
- **Request IDs**: each `readDirectory` request gets an incrementing ID; stale responses are discarded
- Navigation only updates state after a successful response; failed reads show an error but keep the current view

### Message Protocol

All navigation uses URI strings (stringified `vscode.Uri`). The frontend never constructs or manipulates URIs.

```
Webview → Extension:
  { type: "getInitialDirectory" }
  { type: "readDirectory", requestId: number, uri: string }
  { type: "readChildren", uri: string }
  { type: "watchDirectories", uris: string[] }
  { type: "openFile", uri: string, toSide?: boolean }
  { type: "fileAction", action: FileAction, uri: string }
      // reveal | openTerminal | findInFolder | copyPath | copyRelativePath | copyName | duplicate | delete
      // | openWith | openInViewer (files only, offered when the host's capabilities allow; openInViewer for HTML only, isHtmlFile)
  { type: "rename", uri: string, newName: string }
  { type: "create", parentUri: string, name: string, kind: "file" | "directory" }

Extension → Webview:
  { type: "initialDirectory", uri: string, isWorkspace: boolean }  // also the Home button's target
      // also capabilities: { openWith, viewer, download, clipboard }; the menus offer only what's true
  { type: "directoryContents", requestId, uri, entries, parentUri, breadcrumbs }
  { type: "directoryError", requestId, uri, error }
  { type: "childrenContents", uri, entries }
  { type: "childrenError", uri, error }
  { type: "directoryChanged", uri }   // the current directory or a watched folder
```

## UI Stack

- `@pierre/trees` (React) for the file list, themed via `--trees-*-override` variables in `styles.css`
- Tailwind CSS with VS Code theme variables mapped via `@theme inline`
- Lucide React icons

## Key Design Decisions

- **URI-first protocol**: supports `file://`, `vscode-remote://`, UNC paths, any VS Code filesystem provider
- **Backend-authoritative navigation**: avoids cross-platform path bugs; handles non-file schemes correctly
- **Per-directory watchers**: only watches the viewed directory and expanded tree folders; create/delete events only (no change events since we display size/mtime from the initial stat, not live updates). Manual refresh as fallback.
- **On/off setting**: `fileNavigator.enabled` (default `true`) is the view's `when` clause in `package.json`, so turning it off hides the view and its activity bar container with no code involved. Hiding the view disposes the webview, which disposes its watchers. Posit Workbench is expected to override the default to `false`.
- **Self-contained**: no dependencies on other packages in this monorepo
  - Exception: `@posit-dev/positron` is a devDependency for types only. `src/positron.ts` detects Positron at runtime through the global `acquirePositronApi` it injects (what the package's `tryAcquirePositronApi()` does), so nothing from the package is bundled; in VS Code the Positron-only items (Open in Viewer) are hidden.
