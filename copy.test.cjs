const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Copy with Citation neither exports private comments nor erases them', () => {
    const originals = ['highlight', 'underline'].map((type, id) => Object.freeze({
        id, type, text: 'Passage ' + id, pageLabel: String(id + 1), comment: 'Private note ' + id
    }));
    let exported;
    const Zotero = {
        Items: { get: () => ({ id: 10, parentID: 1 }) },
        QuickCopy: {
            annotationsToNote: annotations => annotations,
            getNoteFormat: () => '{}',
            unserializeSetting: JSON.parse
        },
        getMainWindow: () => ({
            Zotero_File_Interface: { exportItemsToClipboard: ([note]) => { exported = note; } }
        })
    };
    const plugin = vm.createContext({ Zotero });
    vm.runInContext(fs.readFileSync(__dirname + '/bootstrap.js', 'utf8'), plugin);
    const reader = { type: 'pdf', itemID: 10, _internalReader: { _state: { annotations: originals } } };
    for (const ids of [[0], [1], [1, 0]]) {
        exported = undefined;
        plugin.addCopyCommands({ reader, params: { ids }, append: (...items) =>
            items.find(item => item.label === 'Copy with Citation').onCommand() });
        assert.doesNotMatch(JSON.stringify(exported), /Private note/);
        const passage = a => [a.text, a.pageLabel];
        assert.deepEqual(Array.from(exported, passage), originals.filter(a => ids.includes(a.id)).map(passage));
    }
});

test('Plain copy and standalone citations exclude notes and unrelated highlights', () => {
    const annotations = [
        { id: 'a', type: 'highlight', text: 'Not selected' },
        { id: 'b', type: 'underline', text: 'A <i>result</i> for x < 5', comment: 'Private', pageLabel: 'iv' }
    ];
    const copies = [];
    const Zotero = {
        Items: { get: () => ({ id: 10, attachmentFilename: 'sample.pdf' }) },
        Utilities: { Internal: { copyTextToClipboard: text => copies.push(text) } }
    };
    const plugin = vm.createContext({ Zotero });
    vm.runInContext(fs.readFileSync(__dirname + '/bootstrap.js', 'utf8'), plugin);
    const reader = { type: 'pdf', itemID: 10, _internalReader: { _state: { annotations } } };
    plugin.addCopyCommands({ reader, params: { ids: ['b'] }, append: (...items) => {
        for (const label of ['Copy Text', 'Copy with Citation']) {
            items.find(item => item.label === label).onCommand();
        }
    } });
    assert.equal(copies[0], 'A result for x < 5');
    assert.match(copies[1], /A result for x < 5.*sample\.pdf.*iv/);
    assert.doesNotMatch(copies[1], /Private|Not selected/);
});
