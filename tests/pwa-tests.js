'use strict';
// Confere se os arquivos do PWA existem e combinam entre si.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const manifest = JSON.parse(read('manifest.webmanifest'));
const html = read('index.html');
const sw = read('sw.js');

function pngSize(file) {
  const png = fs.readFileSync(path.join(root, file));
  assert.strictEqual(png.toString('latin1', 1, 4), 'PNG', file + ' não é PNG');
  return png.readUInt32BE(16) + 'x' + png.readUInt32BE(20);
}

for (const icon of manifest.icons) assert.strictEqual(pngSize(icon.src), icon.sizes, icon.src);
assert.strictEqual(pngSize('icons/apple-touch-icon.png'), '180x180');

// Todo arquivo local usado pela página ou pelo manifesto precisa estar guardado para uso sem internet.
const hrefs = [...html.matchAll(/<link [^>]*href="([^"]+)"/g)].map((m) => m[1]);
assert.ok(hrefs.includes('manifest.webmanifest'));
for (const file of [...hrefs, ...manifest.icons.map((i) => i.src)]) {
  assert.ok(fs.existsSync(path.join(root, file)), file + ' não existe');
  assert.ok(sw.includes(`'${file}'`), file + ' não está em FILES no sw.js');
}

// No GitHub Pages o app fica em /<repositório>/: nada pode apontar para a raiz do domínio.
const page = 'https://exemplo.github.io/password/';
for (const url of [manifest.start_url, manifest.scope, ...manifest.icons.map((i) => i.src), ...hrefs]) {
  assert.ok(new URL(url, page).href.startsWith(page), url + ' sai da pasta do projeto');
}
// O "id" é resolvido a partir da raiz do domínio; sem ele, vale o start_url, que inclui a pasta.
assert.ok(!('id' in manifest), 'manifest.id identificaria o app pela raiz do domínio');

console.log('PWA: ok');
