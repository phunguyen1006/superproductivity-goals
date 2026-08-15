import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { gzipSync } from 'node:zlib';

const indexPath = path.join(process.cwd(), 'dist', 'index.html');
const maxBytes = 100_000;
const html = fs.readFileSync(indexPath, 'utf8');
const scriptPattern = /<script(?<attributes>[^>]*)>(?<source>[\s\S]*?)<\/script>/;
const match = scriptPattern.exec(html);

if (!match?.groups?.source.trim()) {
  throw new Error('Unable to find the inlined application bundle in dist/index.html.');
}

const payload = gzipSync(Buffer.from(match.groups.source), { level: 9 }).toString('base64');
const bootstrap = `const b=Uint8Array.from(atob("${payload}"),c=>c.charCodeAt(0)),s=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text(),u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{await import(u)}finally{URL.revokeObjectURL(u)}`;
const compacted = html.replace(scriptPattern, `<script${match.groups.attributes}>${bootstrap}</script>`);
const size = Buffer.byteLength(compacted);

if (size > maxBytes) {
  throw new Error(`Compacted index.html is ${size} bytes; Super Productivity allows at most ${maxBytes}.`);
}

fs.writeFileSync(indexPath, compacted);
console.log(`Compacted index.html from ${Buffer.byteLength(html)} to ${size} bytes.`);
