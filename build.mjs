import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const local = path => fileURLToPath(new URL(path, import.meta.url));
const read = path => readFileSync(local(path), 'utf8');
const asData = (type, bytes) => `data:${type};base64,${bytes.toString('base64')}`;
const picture = name => asData('image/webp', execFileSync('ffmpeg', [
  '-v', 'error', '-i', local(`assets/${name}.png`), '-c:v', 'libwebp',
  '-preset', 'picture', '-quality', '92', '-f', 'webp', 'pipe:1'
], {maxBuffer: 8 * 1024 * 1024, windowsHide:true}));

const sprites = Object.fromEntries(['rider', 'cockpit', 'rocks', 'saturn', 'mars', 'neptune'].map(name => [name, picture(name)]));
const styles = read('style.css').replace(/url\((assets\/\w+\.woff2)\)/g, (_, file) => `url(${asData('font/woff2', readFileSync(local(file)))})`);
const notices = ['fusion', 'press'].map(font => read(`assets/${font}-OFL.txt`)).join('\n\n');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${styles}</style>`)
  .replace(/assets\/(cover|portrait)\.png/g, (_, name) => picture(name))
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, file) => {
    const source = read(file).replace('`assets/${name}.png`', () => `(${JSON.stringify(sprites)})[name]`);
    return `<script>\n${source}\n</script>`;
  })
  .replace('</body>', () => `<template id="font-licenses">${notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>\n</body>`);

if (/\b(?:src|href)="assets\/|`assets\/|url\(assets\//.test(html)) throw new Error('Offline bundle has unresolved assets');
writeFileSync(local('ring-rider.html'), html);
console.log('ring-rider.html', Buffer.byteLength(html), 'bytes');
