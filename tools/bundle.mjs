// tools/bundle.mjs — Une los módulos de js/ en js/bundle.js para abrir index.html con doble clic (file://).
// No hace falta para jugar ni para GitHub Pages. Úsalo solo si modificas el código:
//   node tools/bundle.mjs
// Cada módulo se envuelve en su propia función (sus nombres no chocan con los de otros módulos) y se
// ordenan automáticamente según sus "import". Los imports circulares no están soportados (da error).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const jsDir = join(root, 'js');
const IMPORT_RE = /^import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"];?[ \t]*$/gm;
const EXPORT_RE = /^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm;

const modules = new Map(); // id -> { deps, code, exports }

function load(file) {
  const id = relative(jsDir, file).replace(/\\/g, '/');
  if (modules.has(id)) return id;
  let src = readFileSync(file, 'utf8');
  const deps = [];
  const mod = { id, deps, code: '', exports: [] };
  modules.set(id, mod);
  src = src.replace(IMPORT_RE, (_, names, from) => {
    const dep = load(resolve(dirname(file), from));
    deps.push(dep);
    const list = names.split(',').map((s) => s.trim()).filter(Boolean)
      .map((s) => { const [a, b] = s.split(/\s+as\s+/); return b ? `${a}: ${b}` : a; });
    return `const { ${list.join(', ')} } = __mods[${JSON.stringify(dep)}];`;
  });
  for (const m of src.matchAll(EXPORT_RE)) mod.exports.push(m[1]);
  src = src.replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/gm, '');
  if (/^\s*(import|export)\s/m.test(src)) throw new Error(`Quedó un import/export sin procesar en ${id}`);
  mod.code = src;
  return id;
}

load(join(jsDir, 'main.js'));

// Orden topológico (dependencias primero)
const order = [], state = new Map();
function visit(id, stack) {
  if (state.get(id) === 2) return;
  if (state.get(id) === 1) throw new Error(`Import circular: ${[...stack, id].join(' -> ')}`);
  state.set(id, 1);
  for (const d of modules.get(id).deps) visit(d, [...stack, id]);
  state.set(id, 2);
  order.push(id);
}
visit('main.js', []);

let out = '// js/bundle.js — GENERADO AUTOMÁTICAMENTE por tools/bundle.mjs. No lo edites a mano.\n';
out += '// Es el mismo código que los módulos de js/, unido para funcionar al abrir index.html con doble clic.\n';
out += '(function () {\n\'use strict\';\nconst __mods = {};\n';
for (const id of order) {
  const m = modules.get(id);
  out += `\n// ===== ${id} =====\n__mods[${JSON.stringify(id)}] = (function () {\n${m.code}\nreturn { ${m.exports.join(', ')} };\n})();\n`;
}
out += '})();\n';
writeFileSync(join(jsDir, 'bundle.js'), out);
console.log(`js/bundle.js generado: ${order.length} módulos, ${(out.length / 1024).toFixed(1)} KB`);
