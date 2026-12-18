# Changelog

## 0.1.2 (unreleased)

- Hide "Reveal in Finder" (or "Reveal in File Explorer") in a browser, such as Posit Workbench, and in remote windows. Before, the item resulted in an error there, because the files are not on your computer (#13).

## 0.1.1

- Open each file in the same editor as the Explorer does: images in the image preview, notebooks in the notebook editor, and other files in their custom editors. Before, images did not open and SVG files and notebooks opened as text (#10).

## 0.1.0

First release.

- Browse any folder on your computer or remote host as a list or as a tree, not only the folders in your workspace.
- Show the size and date modified of each file, with sortable and resizable columns.
- Filter the files in the view.
- Open, rename, duplicate, and delete files and folders, copy paths, and make new files and folders.
- Update the view automatically when files are created or deleted.
- Turn the view on or off with the `fileNavigator.enabled` setting.
