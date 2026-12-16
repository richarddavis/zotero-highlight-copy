#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --check bootstrap.js
node --test copy.test.cjs
zip -Xq - manifest.json bootstrap.js LICENSE > highlight-copy.xpi
unzip -t highlight-copy.xpi

# Publish this file alongside the exact XPI hashed here, not a later rebuild.
node <<'JS'
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { version, homepage_url, applications } = require('./manifest.json');
const { id, strict_min_version, strict_max_version } = applications.zotero;
const hash = createHash('sha256').update(fs.readFileSync('highlight-copy.xpi')).digest('hex');
const update = {
    version,
    update_link: `${homepage_url}/releases/download/v${version}/highlight-copy.xpi`,
    update_hash: 'sha256:' + hash,
    applications: { zotero: { strict_min_version, strict_max_version } }
};
const manifest = { addons: { [id]: { updates: [update] } } };
fs.writeFileSync('updates.json', JSON.stringify(manifest, null, 2) + '\n');
JS
