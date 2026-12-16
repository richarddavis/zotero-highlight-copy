const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(__dirname + '/bootstrap.js', 'utf8');

function openMenu(annotations, ids, attachment = { id: 10, parentID: 1 }) {
    let clipboard;
    const Zotero = {
        Items: { get: () => attachment },
        Utilities: { Internal: { copyTextToClipboard: text => { clipboard = text; } } },
        QuickCopy: {
            annotationsToNote: passages => passages,
            getNoteFormat: () => '{}',
            unserializeSetting: JSON.parse
        },
        getMainWindow: () => ({
            Zotero_File_Interface: { exportItemsToClipboard: ([note]) => { clipboard = note; } }
        })
    };
    const plugin = vm.createContext({ Zotero });
    vm.runInContext(source, plugin);
    const reader = { type: 'pdf', itemID: attachment.id, _internalReader: { _state: { annotations } } };
    const commands = [];
    plugin.addCopyCommands({ reader, params: { ids }, append: (...items) => commands.push(...items) });

    return label => {
        clipboard = undefined;
        commands.find(item => item.label === label).onCommand();
        return clipboard;
    };
}

test('Copy with Citation neither exports private comments nor erases them', () => {
    const originals = ['highlight', 'underline'].map((type, id) => Object.freeze({
        id, type, text: 'Passage ' + id, pageLabel: String(id + 1), comment: 'Private note ' + id
    }));
    const passage = annotation => [annotation.text, annotation.pageLabel];
    for (const ids of [[0], [1], [1, 0]]) {
        const copy = openMenu(originals, ids);
        const exported = copy('Copy with Citation');
        const selected = originals.filter(annotation => ids.includes(annotation.id));
        assert.doesNotMatch(JSON.stringify(exported), /Private note/);
        assert.deepEqual(Array.from(exported, passage), selected.map(passage));
    }
});

test('Plain copy and standalone citations exclude notes and unrelated highlights', () => {
    const annotations = [
        { id: 'a', type: 'highlight', text: 'Not selected' },
        { id: 'b', type: 'underline', text: 'A <i>result</i> for x < 5', comment: 'Private', pageLabel: 'iv' }
    ];
    const copy = openMenu(annotations, ['b'], { id: 10, attachmentFilename: 'sample.pdf' });
    assert.equal(copy('Copy Text'), 'A result for x < 5');
    const citation = copy('Copy with Citation');
    assert.match(citation, /A result for x < 5.*sample\.pdf.*iv/);
    assert.doesNotMatch(citation, /Private|Not selected/);
});

test('Removing inline formatting preserves word boundaries without splitting subscripts', () => {
    const annotations = [
        { id: 1, type: 'highlight', text: 'One<i> two </i>three' },
        { id: 2, type: 'underline', text: 'A<b> <i>short</i> </b>test of H<sub>2</sub>O' }
    ];
    const copy = openMenu(annotations, [2, 1]);
    assert.equal(copy('Copy Text'), 'One two three\n\nA short test of H2O');
});
