'use strict';
// Roda os testes do núcleo de geração: extrai <script id="core"> do index.html e executa num contexto vm.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const nodeCrypto = require('crypto');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const match = html.match(/<script id="core">([\s\S]*?)<\/script>/);
if (!match) {
  console.error('Bloco <script id="core"> não encontrado em index.html');
  process.exit(1);
}

const ctx = vm.createContext({
  crypto: { getRandomValues: (arr) => nodeCrypto.randomFillSync(arr) },
  Uint32Array,
});
vm.runInContext(match[1], ctx);

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok   ' + name);
  } catch (err) {
    failed++;
    console.log('  FAIL ' + name + '\n       ' + err.message);
  }
}

const ALL = { upper: true, lower: true, numbers: true, symbols: true };

test('tamanho exato de 1 a 50', () => {
  for (let n = 1; n <= 50; n++) assert.strictEqual(ctx.generatePassword(n, ALL).length, n);
});

test('só usa tipos marcados', () => {
  const only = { upper: false, lower: true, numbers: true, symbols: false };
  for (let i = 0; i < 200; i++) assert.match(ctx.generatePassword(20, only), /^[a-z0-9]+$/);
});

test('tem pelo menos um de cada tipo marcado', () => {
  for (let i = 0; i < 500; i++) {
    const p = ctx.generatePassword(4, ALL);
    assert.match(p, /[A-Z]/);
    assert.match(p, /[a-z]/);
    assert.match(p, /[0-9]/);
    assert.ok([...p].some((c) => ctx.CHARSETS.symbols.includes(c)), 'sem símbolo: ' + p);
  }
});

test('tamanho 1 com 4 tipos: 1 caractere válido', () => {
  const all = Object.values(ctx.CHARSETS).join('');
  for (let i = 0; i < 200; i++) {
    const p = ctx.generatePassword(1, ALL);
    assert.strictEqual(p.length, 1);
    assert.ok(all.includes(p));
  }
});

test('tamanho 2 com 4 tipos: 2 tipos diferentes', () => {
  const typeOf = (c) => Object.keys(ctx.CHARSETS).find((k) => ctx.CHARSETS[k].includes(c));
  for (let i = 0; i < 200; i++) {
    const [a, b] = ctx.generatePassword(2, ALL);
    assert.notStrictEqual(typeOf(a), typeOf(b));
  }
});

test('só um tipo marcado', () => {
  const p = ctx.generatePassword(30, { upper: false, lower: false, numbers: true, symbols: false });
  assert.match(p, /^[0-9]{30}$/);
});

test('nenhum tipo lança erro', () => {
  assert.throws(() =>
    ctx.generatePassword(10, { upper: false, lower: false, numbers: false, symbols: false }),
    /Nenhum tipo selecionado/
  );
});

test('CHARSETS exatos', () => {
  assert.strictEqual(ctx.CHARSETS.symbols, '!@#$%^&*()-_=+[]{};:,.<>?/');
  assert.strictEqual(ctx.CHARSETS.numbers, '0123456789');
  assert.strictEqual(ctx.CHARSETS.upper, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert.strictEqual(ctx.CHARSETS.lower, 'abcdefghijklmnopqrstuvwxyz');
});

test('randomInt rejeita valores enviesados', () => {
  // max = 10: limite = floor(2^32/10)*10 = 4294967290; 4294967295 deve ser descartado
  const seq = [4294967295, 7];
  const fake = (arr) => {
    arr[0] = seq.shift();
    return arr;
  };
  assert.strictEqual(ctx.randomInt(10, fake), 7);
});

test('lockedType', () => {
  assert.strictEqual(
    ctx.lockedType({ upper: false, lower: true, numbers: false, symbols: false }),
    'lower'
  );
  assert.strictEqual(ctx.lockedType(ALL), null);
});

console.log(`\n${passed} passou, ${failed} falhou`);
process.exit(failed ? 1 : 0);
