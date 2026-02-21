const fs = require('fs');
const blk = fs.readFileSync('fixtures/blocks/blk04330.dat');
console.log('Total bytes:', blk.length);
console.log('First 20 bytes:', blk.subarray(0, 20).toString('hex'));
const magic = blk.subarray(0, 4).toString('hex');
console.log('Magic:', magic);
if (magic === 'f9beb4d9') {
    const size = blk.readUInt32LE(4);
    console.log('Block size declared:', size);
    console.log('Data available:', blk.length - 8);
}
