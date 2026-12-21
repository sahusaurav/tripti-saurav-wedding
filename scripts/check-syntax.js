const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const excluded = new Set(['node_modules', '.git']);
const files = [];

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) collect(path.join(directory, entry.name));
    } else if (entry.name.endsWith('.js')) {
      files.push(path.join(directory, entry.name));
    }
  }
}

collect(root);
files.forEach((file) => new vm.Script(fs.readFileSync(file, 'utf8'), { filename: path.relative(root, file) }));
console.log(`Parsed ${files.length} JavaScript files.`);
