const fs = require('fs');
const blk = fs.readFileSync('fixtures/blocks/blk04330.dat');
const magic = Buffer.from([0xf9, 0xbe, 0xb4, 0xd9]);
const idx = blk.indexOf(magic);
console.log('blk04330.dat Magic found at index:', idx);

try {
    const blk2 = fs.readFileSync('fixtures/blocks/blk05051.dat');
    const idx2 = blk2.indexOf(magic);
    console.log('blk05051.dat Magic found at index:', idx2);
} catch (e) { console.log('blk05051.dat not read'); }
