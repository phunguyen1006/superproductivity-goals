import fs from 'node:fs';
import path from 'node:path';

const zipPath = path.join(process.cwd(), 'dist', 'super-productivity-goals.zip');
const indexPath = path.join(process.cwd(), 'dist', 'index.html');
if (!fs.existsSync(zipPath)) throw new Error(`Package not found: ${zipPath}`);
if (!fs.existsSync(indexPath)) throw new Error(`Built index not found: ${indexPath}`);
const indexSize = fs.statSync(indexPath).size;
if (indexSize > 100_000) throw new Error(`index.html is ${indexSize} bytes; Super Productivity allows at most 100000.`);
const data = fs.readFileSync(zipPath);
const text = data.toString('latin1');
const required = ['manifest.json', 'index.html', 'icon.svg', 'plugin.js'];
for (const name of required) if (!text.includes(name)) throw new Error(`ZIP is missing ${name}`);
const forbidden = ['node_modules/', '.env', '.map', 'codex.md', 'src/'];
for (const name of forbidden) if (text.includes(name)) throw new Error(`ZIP contains forbidden entry: ${name}`);
if (data.length < 5_000) throw new Error('ZIP is unexpectedly small.');
console.log(`Validated ${zipPath}: index.html is ${indexSize} bytes; required assets present; no source maps, sources, secrets, or node_modules.`);
