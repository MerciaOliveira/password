# Gerador de Senhas — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Uma página `index.html` única que gera senhas aleatórias seguras, com barra de tamanho (1 a 50), quatro tipos de caractere, botão de copiar e botão "Gerar nova senha".

**Architecture:** Um arquivo `index.html` com dois blocos `<script>`. `<script id="core">` contém só funções puras de geração (sem DOM). O segundo `<script>` liga a tela a essas funções. Um script Node (`tests/run-tests.js`) lê o `index.html`, extrai o bloco `core` e roda os testes nele com `vm`. O app continua sendo um arquivo só.

**Tech Stack:** HTML, CSS e JavaScript puros, sem dependências. Testes com Node 14 (`assert` e `vm` nativos, sem npm). Git.

**Spec:** `docs/2026-12-24-gerador-senhas-design.md`

## Global Constraints

- O app inteiro fica num único `index.html` que abre com duplo clique (`file://`): sem build, sem CDN, sem internet.
- Tamanho: barra de 1 a 50. Ao abrir, tamanho 16 e as quatro caixas marcadas.
- Conjuntos de caracteres, exatamente:
  - maiúsculas `ABCDEFGHIJKLMNOPQRSTUVWXYZ`
  - minúsculas `abcdefghijklmnopqrstuvwxyz`
  - números `0123456789`
  - símbolos `!@#$%^&*()-_=+[]{};:,.<>?/`
- O sorteio usa `crypto.getRandomValues`, sem viés de módulo. Nunca usar `Math.random`.
- Mexer na barra ou numa caixa gera uma nova senha na hora.
- Botões "Copiar" e "Gerar nova senha" lado a lado, abaixo da senha.
- "Copiado!" por cerca de 1,5 s após copiar. Plano B: `document.execCommand('copy')`.
- Textos da tela em português: título "Gerador de Senhas", "Tamanho:", "Letras maiúsculas (A-Z)", "Letras minúsculas (a-z)", "Números (0-9)", "Símbolos (!@#$...)", "Copiar", "Gerar nova senha", "Copiado!".
- Os testes rodam com Node 14.18 (não há `node:test` nem `crypto.webcrypto`).

## Review Focus

1. **Tamanho 1 com os 4 tipos marcados:** a senha tem exatamente 1 caractere, de um dos tipos marcados (teste na Task 1).
2. **Só um tipo marcado:** a caixa desse tipo fica travada e não pode ser desmarcada, e a senha só tem esse tipo (teste de `lockedType` na Task 1, verificação manual na Task 2).
3. **A cópia falha** (Clipboard API ausente ou recusada em `file://`): a página usa `execCommand`. Se também falhar, o botão mostra "Não foi possível copiar" e a senha fica selecionada para copiar com Ctrl+C (verificação manual na Task 2).
4. **Símbolos `<`, `>` e `&` na senha** aparecem como texto e não quebram a página. A senha é escrita com `textContent`, nunca com `innerHTML` (verificação manual na Task 2).
5. **Senha de 50 caracteres em tela estreita:** quebra de linha (`word-break: break-all`), sem rolagem horizontal (verificação manual na Task 2).

---

### Task 1: Núcleo de geração e testes

**Files:**
- Create: `index.html` (por enquanto só o esqueleto mínimo e o `<script id="core">`)
- Create: `tests/run-tests.js`

**Interfaces:**
- Produces (funções globais no `<script id="core">`):
  - `CHARSETS: { upper: string, lower: string, numbers: string, symbols: string }`
  - `randomInt(max: number, getRandomValues?: (arr: Uint32Array) => Uint32Array) => number`: inteiro em `[0, max)`. O padrão é `crypto.getRandomValues.bind(crypto)`. Usa rejeição: descarta `x >= Math.floor(2**32 / max) * max` e sorteia de novo.
  - `generatePassword(length: number, options: { upper: boolean, lower: boolean, numbers: boolean, symbols: boolean }, getRandomValues?) => string`
  - `lockedType(options) => 'upper' | 'lower' | 'numbers' | 'symbols' | null`: devolve a chave quando só ela está marcada, senão `null`.
- Algoritmo de `generatePassword`:
  1. Tipos marcados = chaves `true`, na ordem upper, lower, numbers, symbols. Se não houver nenhum, lançar `Error('Nenhum tipo selecionado')`.
  2. Embaralhar os tipos (Fisher–Yates com `randomInt`) e pegar os primeiros `min(length, nTipos)`. Sortear um caractere de cada.
  3. Completar até `length` com caracteres sorteados da união dos tipos marcados.
  4. Embaralhar o resultado (Fisher–Yates) e juntar numa string.

- [ ] **Step 1: Iniciar o repositório e salvar o desenho**

```bash
cd /c/Projects/gerador-senhas && git init
git add -- docs/ && git commit -m "docs: desenho e plano do gerador de senhas"
```

- [ ] **Step 2: Escrever `tests/run-tests.js` com os testes que falham**

O executor lê `../index.html` (`path.join(__dirname, '..', 'index.html')`), extrai com regex o conteúdo de `<script id="core">…</script>` e roda com `vm.runInContext` num contexto que tem `crypto: { getRandomValues: a => require('crypto').randomFillSync(a) }`. Cada teste é um `test(nome, fn)` que conta acertos e falhas. Ao final, imprime `N passou, M falhou` e encerra com `process.exit(M ? 1 : 0)`.

Testes (`ctx` é o contexto do vm, `ALL` = os quatro tipos `true`):

```js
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
    assert.match(p, /[A-Z]/); assert.match(p, /[a-z]/); assert.match(p, /[0-9]/);
    assert.ok([...p].some(c => ctx.CHARSETS.symbols.includes(c)));
  }
});
test('tamanho 1 com 4 tipos: 1 caractere válido', () => {
  const all = Object.values(ctx.CHARSETS).join('');
  for (let i = 0; i < 200; i++) {
    const p = ctx.generatePassword(1, ALL);
    assert.strictEqual(p.length, 1); assert.ok(all.includes(p));
  }
});
test('tamanho 2 com 4 tipos: 2 tipos diferentes', () => {
  const typeOf = c => Object.keys(ctx.CHARSETS).find(k => ctx.CHARSETS[k].includes(c));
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
  assert.throws(() => ctx.generatePassword(10, { upper: false, lower: false, numbers: false, symbols: false }));
});
test('CHARSETS exatos', () => {
  assert.strictEqual(ctx.CHARSETS.symbols, '!@#$%^&*()-_=+[]{};:,.<>?/');
  assert.strictEqual(ctx.CHARSETS.numbers, '0123456789');
  assert.strictEqual(ctx.CHARSETS.upper.length, 26); assert.strictEqual(ctx.CHARSETS.lower.length, 26);
});
test('randomInt rejeita valores enviesados', () => {
  // max = 10: limite = floor(2^32/10)*10 = 4294967290; 4294967295 deve ser descartado
  const seq = [4294967295, 7];
  const fake = arr => { arr[0] = seq.shift(); return arr; };
  assert.strictEqual(ctx.randomInt(10, fake), 7);
});
test('lockedType', () => {
  assert.strictEqual(ctx.lockedType({ upper: false, lower: true, numbers: false, symbols: false }), 'lower');
  assert.strictEqual(ctx.lockedType(ALL), null);
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `node tests/run-tests.js`
Expected: falha, porque o `index.html` ainda não existe (ou não tem o bloco `core`).

- [ ] **Step 4: Criar `index.html` com `<!DOCTYPE html>`, `lang="pt-BR"` e `<meta charset="utf-8">`, e implementar o `<script id="core">`**

Usar declarações `function` (não `const` nem módulos), para que as funções virem globais no `vm` e no navegador.

- [ ] **Step 5: Rodar e ver passar**

Run: `node tests/run-tests.js`
Expected: `10 passou, 0 falhou`, código de saída 0.

- [ ] **Step 6: Commit**

```bash
git add -- index.html tests/run-tests.js && git commit -m "feat: núcleo de geração de senhas com testes"
```

---

### Task 2: Tela e interação

**Files:**
- Modify: `index.html` (estrutura, `<style>` e o segundo `<script>`)

**Interfaces:**
- Consumes: `generatePassword`, `lockedType`, `CHARSETS` da Task 1.
- IDs dos elementos: `#password` (div), `#copy` (button), `#regenerate` (button), `#length` (`input type=range min=1 max=50 value=16`), `#length-value` (span), e checkboxes `#upper`, `#lower`, `#numbers`, `#symbols` (todos `checked`).

- [ ] **Step 1: Montar a estrutura conforme o desenho da tela**

Ordem: título, `#password`, linha com `#copy` e `#regenerate` lado a lado, "Tamanho: " + `#length-value`, a barra com os rótulos 1 e 50, e as quatro caixas com os textos das Global Constraints. Cada caixa fica dentro de um `<label>`, para o texto ser clicável.

- [ ] **Step 2: Estilo**

Cartão centralizado, `max-width` ~480px. `#password` em fonte monoespaçada, com `word-break: break-all` e `min-height` de uma linha. Linha dos botões com `display: flex; gap; flex-wrap: wrap`, para empilhar em tela estreita. Sem rolagem horizontal até 320px de largura.

- [ ] **Step 3: Ligar o comportamento**

- `readOptions()` lê as caixas. `render()` faz `#password.textContent = generatePassword(+length.value, opts)`, atualiza `#length-value` e desabilita só a caixa de `lockedType(opts)` (as outras ficam habilitadas).
- Chamar `render()` ao carregar a página, no evento `input` da barra (não `change`, para atualizar enquanto arrasta), no `change` de cada caixa e no clique de `#regenerate`.
- `#copy`: tenta `navigator.clipboard.writeText`. Se não existir ou rejeitar, cai em `execCommand('copy')` com um `textarea` temporário. Sucesso: o texto do botão vira "Copiado!" e volta para "Copiar" após 1500 ms. Falha total: o botão mostra "Não foi possível copiar", seleciona o texto de `#password` com `Range` e `Selection`, e volta ao normal após 1500 ms.

- [ ] **Step 4: Testes automáticos ainda passam**

Run: `node tests/run-tests.js`
Expected: `10 passou, 0 falhou`.

- [ ] **Step 5: Verificação manual (duplo clique no `index.html`, no Chrome ou no Edge)**

- [ ] Ao abrir, já aparece uma senha de 16 caracteres e "Tamanho: 16".
- [ ] Arrastar a barra muda o número e a senha enquanto arrasta. Nos extremos, as senhas têm 1 e 50 caracteres.
- [ ] Desmarcar "Símbolos" faz a senha mudar e ficar sem símbolos. O mesmo vale para cada tipo.
- [ ] Com só uma caixa marcada, essa caixa fica desabilitada. Ao marcar outra, ela volta a funcionar.
- [ ] "Gerar nova senha" troca a senha e mantém o tamanho e os tipos.
- [ ] "Copiar" mostra "Copiado!", volta a "Copiar", e colar no Bloco de Notas dá a senha exata.
- [ ] Uma senha com `<`, `>` e `&` aparece normalmente (gerar várias com só "Símbolos" marcado).
- [ ] Com 50 caracteres e a janela estreitada até ~320px (ou o modo celular do DevTools), a senha quebra a linha, os botões empilham e não há rolagem horizontal.
- [ ] O console do DevTools não mostra erros.

- [ ] **Step 6: Commit**

```bash
git add -- index.html && git commit -m "feat: tela do gerador de senhas"
```
