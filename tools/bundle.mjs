// tools/bundle.mjs — Une los módulos de js/ en js/bundle.js para poder abrir index.html con doble clic (file://).
// No es necesario para jugar ni para GitHub Pages. Úsalo solo si modificas el código:
//   node tools/bundle.mjs
// Funciona porque todos los nombres exportados son únicos en el proyecto: basta con quitar
// los "import" y los "export" y poner los archivos en orden de dependencias dentro de una función.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORDER = [
  'utils.js', 'data.js', 'audio.js', 'state.js', 'map.js', 'buildings.js', 'render.js', 'input.js',
  'enemy.js', 'combat.js', 'missions.js', 'ui.js', 'menus.js', 'main.js',
];

let out = '// js/bundle.js — GENERADO AUTOMÁTICAMENTE por tools/bundle.mjs. No lo edites a mano.\n';
out += '// Es el mismo código que los módulos de js/, unido para funcionar al abrir index.html con doble clic.\n';
out += '(function () {\n\'use strict\';\n';
for (const file of ORDER) {
  let src = readFileSync(join(root, 'js', file), 'utf8');
  src = src.replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, ''); // quita imports (también multilínea)
  src = src.replace(/^export\s+(?=(const|let|function|class|async)\b)/gm, '');  // quita "export"
  if (/^\s*(import|export)\s/m.test(src)) throw new Error(`Quedó un import/export sin procesar en ${file}`);
  out += `\n// ===== ${file} =====\n${src}`;
}
out += '\n})();\n';
writeFileSync(join(root, 'js', 'bundle.js'), out);
console.log(`js/bundle.js generado (${(out.length / 1024).toFixed(1)} KB)`);
