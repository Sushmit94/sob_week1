const fs = require('fs');
const rev = fs.readFileSync('fixtures/blocks/rev05051.dat');
const magic = Buffer.from([0xf9, 0xbe, 0xb4, 0xd9]);
const idx = rev.indexOf(magic);
console.log('rev05051.dat Magic found at index:', idx);
console.log('First 8 bytes:', rev.subarray(0, 8).toString('hex'));
