import fs from 'node:fs';
import path from 'node:path';
import archiver from 'archiver';

const root = process.cwd();
const dist = path.join(root, 'dist');
const indexPath = path.join(dist, 'index.html');
const manifestPath = path.join(root, 'manifest.json');
const iconPath = path.join(root, 'icon.svg');
const pluginPath = path.join(root, 'plugin.js');
const zipPath = path.join(dist, 'super-productivity-goals.zip');

for (const file of [indexPath, manifestPath, iconPath, pluginPath]) {
  if (!fs.existsSync(file)) throw new Error(`Required package asset is missing: ${file}`);
}

const html = fs.readFileSync(indexPath, 'utf8');
const indexSize = fs.statSync(indexPath).size;
if (indexSize > 100_000) throw new Error(`index.html is ${indexSize} bytes; Super Productivity allows at most 100000.`);
if (!/<script[^>]*>[^<]/s.test(html)) throw new Error('index.html does not contain an inline JavaScript bundle.');
if (/<script[^>]+src=/i.test(html) || /<link[^>]+href=["'][^"']+\.css/i.test(html)) throw new Error('index.html references a non-portable external bundle.');
if (/https?:\/\//i.test(html)) throw new Error('Production iframe contains an external URL.');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.id !== 'super-productivity-goals' || manifest.iFrame !== true) throw new Error('Manifest identity or iframe configuration is invalid.');
if (manifest.permissions.includes('http') || manifest.permissions.includes('nodeExecution')) throw new Error('Manifest requests a forbidden network or Node capability.');

if (fs.existsSync(zipPath)) fs.rmSync(zipPath);
const output = fs.createWriteStream(zipPath);
const archive = archiver('zip', { zlib: { level: 9 } });
const completed = new Promise((resolve, reject) => { output.on('close', resolve); output.on('error', reject); archive.on('error', reject); });
archive.pipe(output);
archive.file(indexPath, { name: 'index.html' });
archive.file(manifestPath, { name: 'manifest.json' });
archive.file(iconPath, { name: 'icon.svg' });
archive.file(pluginPath, { name: 'plugin.js' });
await archive.finalize();
await completed;
console.log(`Created ${zipPath} (${archive.pointer()} bytes)`);
