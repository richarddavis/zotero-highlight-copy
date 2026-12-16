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

function addCopyCommands({ reader, params, append }) {
    if (reader.type !== 'pdf' || !params.ids?.length) return;

    const annotations = getSelectedAnnotations(reader, params.ids);
    if (!annotations.length) return;

    const attachment = Zotero.Items.get(reader.itemID);
    if (!attachment) return;

    append({
        label: 'Copy Text',
        onCommand() {
            const passages = annotations.map(annotation => plainText(annotation.text));
            Zotero.Utilities.Internal.copyTextToClipboard(passages.join('\n\n'));
        }
    }, {
        label: 'Copy with Citation',
        onCommand: () => copyWithCitation(attachment, annotations)
    });
}

function getSelectedAnnotations(reader, ids) {
    const wanted = new Set(ids);
    const selected = [];

    // Read unsaved edits in document order, but build the array in the plugin's JS realm.
    for (const annotation of reader._internalReader._state.annotations) {
        if (!wanted.has(annotation.id)) continue;

        const { id, type, text, color, pageLabel, position, tags } = annotation;
        if (type !== 'highlight' && type !== 'underline') return [];
        if (!text?.trim()) return [];

        // Pass only these fields to Quick Copy so private comments never enter the note.
        selected.push({ id, type, text, color, pageLabel, position, tags, attachmentItemID: reader.itemID });
    }
    return selected.length === wanted.size ? selected : [];
}

function plainText(text) {
    // Unwrap nested formatting before trimming the passage, not the individual spans.
    let previous;
    do {
        previous = text;
        text = text.replace(/<(i|b|sub|sup)>([\s\S]*?)<\/\1>/gi, '$2');
    } while (text !== previous);
    return text.trim();
}

function copyWithCitation(attachment, annotations) {
    if (!attachment.parentID) {
        const title = attachment.attachmentFilename || attachment.getField('title');
        const passages = annotations.map(annotation => formatStandaloneCitation(title, annotation));
        Zotero.Utilities.Internal.copyTextToClipboard(passages.join('\n\n'));
        return;
    }

    const note = Zotero.QuickCopy.annotationsToNote(annotations);
    const format = Zotero.QuickCopy.unserializeSetting(Zotero.QuickCopy.getNoteFormat());
    Zotero.getMainWindow().Zotero_File_Interface.exportItemsToClipboard([note], format);
}

function formatStandaloneCitation(title, annotation) {
    const page = annotation.pageLabel || annotation.position.pageIndex + 1;
    return `“${plainText(annotation.text)}” (${title}, p. ${page})`;
}
