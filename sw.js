'use strict';
// Faz o app abrir sem internet: responde com a cópia guardada e, em segundo plano,
// busca a versão nova, que aparece na próxima abertura.
// Nenhuma senha passa por aqui: só os arquivos do app são guardados.
const PREFIX = 'gerador-senhas-';
const CACHE = PREFIX + 'v1';
const PAGE = './'; // './index.html' não entra: alguns servidores o redirecionam para './'
const FILES = [
  PAGE,
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

const absolute = (file) => new URL(file, self.registration.scope).href;

// Endereço guardado que corresponde ao pedido, ou null se o pedido não for do app.
function cacheKey(request) {
  if (request.method !== 'GET') return null;
  const url = new URL(request.url);
  const clean = url.origin + url.pathname;
  if (clean === absolute('index.html')) return absolute(PAGE);
  return FILES.some((file) => absolute(file) === clean) ? clean : null;
}

async function refresh(key) {
  const response = await fetch(key, { cache: 'no-cache' });
  // Um redirecionamento pode ser a tela de login de um Wi-Fi público: não guardar.
  if (response.ok && !response.redirected) {
    const cache = await caches.open(CACHE);
    await cache.put(key, response.clone());
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((file) => new Request(absolute(file), { cache: 'no-cache' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Só apaga caches deste app: outros sites podem dividir o mesmo domínio.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const key = cacheKey(event.request);
  if (!key) return;
  const update = refresh(key);
  event.waitUntil(update.catch(() => {})); // sem internet, fica valendo a cópia guardada
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(key)).then((hit) => hit || update));
});
