const fs = require('fs');
const zlib = require('zlib');
const files = fs.readdirSync('fixtures/blocks');

files.forEach(file => {
    if (file.endsWith('.gz')) {
        const input = fs.createReadStream(`fixtures/blocks/${file}`);
        const output = fs.createWriteStream(`fixtures/blocks/${file.slice(0, -3)}`);
        input.pipe(zlib.createGunzip()).pipe(output);
        console.log(`Unzipped ${file}`);
    }
});
