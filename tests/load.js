// Lädt Dateien der Library so, wie der Browser es mit <script> tut, und gibt QLEF zurück.
//   const QLEF = load('core/analysis.js');
// Die Library weiß nichts von den Tests: Hier steht der einzige Verweis auf ihren Ordner.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const LIBRARY = path.join(__dirname, '..');

module.exports = function load(...files) {
  globalThis.QLEF = { typen: {} };
  files.forEach(f => vm.runInThisContext(fs.readFileSync(path.join(LIBRARY, f), 'utf8'), { filename: path.join(LIBRARY, f) }));
  return globalThis.QLEF;
};
