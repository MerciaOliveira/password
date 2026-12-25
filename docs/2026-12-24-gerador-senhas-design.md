# Gerador de senhas — desenho

## Para que serve
Uma página para criar senhas aleatórias para as próprias contas. Ela abre com dois cliques num arquivo .html, sem instalar nada, sem passo de preparo e sem internet.

## Como fazer
- **Escolhido:** um único arquivo `index.html`, com o estilo (CSS) e o código (JavaScript) dentro dele.
- **Descartado:** três arquivos separados. Funciona, mas se um deles for copiado sozinho a página quebra.
- **Descartado:** um framework (React, Vue etc.). Exige um passo de preparo ou internet, o que contraria o "clique e abre".

## Tela
```
┌──────────────────────────────────────────────────┐
│                Gerador de Senhas                 │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │ k7#Qm2!pZx9&Lr4T                         │    │
│  └──────────────────────────────────────────┘    │
│        [ Copiar ]   [ Gerar nova senha ]         │
│                                                  │
│  Tamanho: 16                                     │
│  1 ━━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 50   │
│                                                  │
│  [x] Letras maiúsculas (A-Z)                     │
│  [x] Letras minúsculas (a-z)                     │
│  [x] Números (0-9)                               │
│  [x] Símbolos (!@#$...)                          │
└──────────────────────────────────────────────────┘
```
Os botões "Copiar" e "Gerar nova senha" ficam lado a lado, logo abaixo da senha (pedido pela usuária). A senha fica sozinha numa linha porque, com 50 caracteres, ela precisa da largura toda. Numa tela de celular estreita, os botões podem ficar um embaixo do outro.

## Comportamento (pedido pela usuária)
- A página gera uma senha automaticamente ao abrir.
- A barra vai de 1 a 50 e define o número de caracteres.
- As caixas de seleção definem os tipos de caractere. Um tipo desmarcado nunca aparece na senha.
- Mexer na barra ou em qualquer caixa gera uma nova senha na hora.
- O botão "Gerar nova senha" cria outra senha com as mesmas opções.
- O botão "Copiar" copia a senha para a área de transferência.

## Decisões minhas (podem ser corrigidas)
- **Ao abrir:** tamanho 16, com as quatro caixas marcadas.
- **Número ao lado da barra:** o tamanho escolhido aparece ao lado e se atualiza enquanto a barra é arrastada.
- **Última caixa marcada:** não pode ser desmarcada, para nunca gerar uma senha vazia.
- **Um de cada tipo:** a senha sempre tem pelo menos um caractere de cada tipo marcado, quando o tamanho permitir. Por exemplo, com tamanho 2 e quatro tipos marcados, a senha terá 2 tipos diferentes, sorteados.
- **Sorteio:** usa o gerador seguro do navegador (`crypto.getRandomValues`), sem viés de módulo, e não o `Math.random`.
- **Símbolos:** `!@#$%^&*()-_=+[]{};:,.<>?/`
- **Ao copiar:** o botão mostra "Copiado!" por cerca de 1,5 segundo. Se o navegador não tiver o recurso moderno de copiar, a página usa um plano B (`execCommand('copy')`).
- **Visual:** limpo e centralizado, com a senha em fonte monoespaçada. Funciona também na tela do celular.

## Fora do escopo
- Guardar senhas ou um histórico de senhas.
- Medidor de força da senha.
- Opção para excluir caracteres parecidos (0/O, l/1).

## Testes
Funções de sorteio testáveis (gerar senha, garantir um de cada tipo, respeitar os tipos desmarcados) mais uma verificação manual no navegador.
