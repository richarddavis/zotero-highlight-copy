# Highlight Copy for Zotero 10

Right-click an existing PDF highlight or underline to copy the passage **with or without a citation**. Both commands leave your annotation comments out of the clipboard.

**[Download Highlight Copy (.xpi)](https://github.com/richarddavis/zotero-highlight-copy/releases/latest/download/highlight-copy.xpi)** · [Releases](https://github.com/richarddavis/zotero-highlight-copy/releases) · [Report a problem](https://github.com/richarddavis/zotero-highlight-copy/issues)

## Install

1. Download `highlight-copy.xpi` from the link above. If your browser tries to install it, right-click the link and choose **Save Link As…** instead.
2. In Zotero desktop, open **Tools → Plugins**.
3. Click the gear icon, choose **Install Plugin From File…**, and select the downloaded `.xpi`.
4. Open a PDF and right-click a saved highlight or underline on the page or in the annotations sidebar.

Requires Zotero 10.0.x. Tested on macOS with Zotero 10.0.10. This is an independent plugin, not part of Zotero.

## What gets copied?

| Right-click command | Example paste |
| --- | --- |
| **Copy Text** | Feedback works best when it is specific. |
| **Copy with Citation** | “Feedback works best when it is specific.” (Sample, 2026, p. 12) |

**Copy with Citation** uses Zotero’s annotation template and note Quick Copy settings. Your formatting and links may differ from the example. For a standalone PDF with no parent item, it uses the filename and page number instead. The citation is formatted text, not a live Word citation.

## Copy multiple highlights or underlines

1. Click the first highlight or underline on the PDF page or in the annotations sidebar. The sidebar is handy for passages on different pages.
2. Hold **⌘ Command** on macOS or **Ctrl** on Windows and Linux while clicking each additional highlight or underline.
3. Release the key, then right-click **one of the selected passages** and choose **Copy Text** or **Copy with Citation**.

Passages are copied in document order, regardless of the order you selected them. **Copy Text** separates them with a blank line. **Copy with Citation** cites each passage separately.

If the commands are missing, check that every selected annotation is a highlight or underline with text. A temporary text selection uses Zotero’s normal menu.

## Privacy and updates

The plugin does not change your annotations, save a note, or override Ctrl/Cmd+C. It omits comments before passing the passages to Zotero for formatting. The plugin code makes no network requests. Zotero can check GitHub Releases for plugin updates. Disable or remove Highlight Copy in **Tools → Plugins**.

## Build and test

Run `sh build.sh` with Node.js 20+ and the `zip` and `unzip` commands installed. No npm dependencies are needed. The script runs the tests and builds `highlight-copy.xpi` and a matching `updates.json` with a SHA-256 checksum. Only `bootstrap.js`, `manifest.json`, and the license go into the installer.

For a manual check, add comments to a highlight and an underline. Copy each individually and then both together. Verify that neither command includes comments, citations match the source and page, and the original comments are still there.

The plugin uses Zotero’s `createAnnotationContextMenu` event and internal reader and clipboard APIs. Retest on new Zotero versions before changing the compatibility range.

## License

[GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0-only).
