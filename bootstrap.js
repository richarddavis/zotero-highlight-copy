'use strict';

const MENU = 'createAnnotationContextMenu';

function install() {}
function uninstall() {}
function onMainWindowLoad() {}
function onMainWindowUnload() {}

function startup({ id }) {
    Zotero.Reader.registerEventListener(MENU, addCopyCommands, id);
}

function shutdown() {
    Zotero.Reader.unregisterEventListener(MENU, addCopyCommands);
}

function plainText(text) {
    // Only strip paired formatting supported by Zotero, not literal math or HTML examples.
    return text.replace(/<(i|b|sub|sup)>([\s\S]*?)<\/\1>/gi,
        (_, tag, content) => plainText(content)).trim();
}

function copyWithCitation(attachment, annotations) {
    // A standalone PDF has no bibliographic item for Zotero to cite.
    if (!attachment.parentID) {
        const title = attachment.attachmentFilename || attachment.getField('title');
        const passages = annotations.map(a => {
            const page = a.pageLabel || a.position.pageIndex + 1;
            return `“${plainText(a.text)}” (${title}, p. ${page})`;
        });
        Zotero.Utilities.Internal.copyTextToClipboard(passages.join('\n\n'));
        return;
    }

    // Same export path as Zotero's library annotation Quick Copy. No saved note.
    const note = Zotero.QuickCopy.annotationsToNote(annotations);
    const format = Zotero.QuickCopy.unserializeSetting(Zotero.QuickCopy.getNoteFormat());
    Zotero.getMainWindow().Zotero_File_Interface.exportItemsToClipboard([note], format);
}

function addCopyCommands({ reader, params, append }) {
    if (reader.type !== 'pdf' || !params.ids?.length) return;

    // Use the reader's live annotations (including edits not yet saved), in
    // document order. Target the menu IDs, not the current keyboard focus.
    const ids = new Set(params.ids);
    // Keep callbacks and clipboard payloads in the plugin's JS realm.
    const selected = [];
    for (const a of reader._internalReader._state.annotations) {
        if (ids.has(a.id)) selected.push(a);
    }
    if (selected.length !== ids.size || !selected.every(a =>
        (a.type === 'highlight' || a.type === 'underline') && a.text?.trim())) return;

    const attachment = Zotero.Items.get(reader.itemID);
    if (!attachment) return;
    // Omit private comments before Zotero expands the annotation note template.
    const annotations = selected.map(a => ({
        id: a.id, type: a.type, text: a.text,
        color: a.color, pageLabel: a.pageLabel, position: a.position,
        tags: a.tags, attachmentItemID: attachment.id
    }));

    append({
        label: 'Copy Text',
        onCommand() {
            const text = annotations.map(a => plainText(a.text)).join('\n\n');
            Zotero.Utilities.Internal.copyTextToClipboard(text);
        }
    }, {
        label: 'Copy with Citation',
        onCommand() {
            copyWithCitation(attachment, annotations);
        }
    });
}
