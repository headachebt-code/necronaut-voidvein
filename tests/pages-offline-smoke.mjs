import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const origin = 'https://example.github.io';
const scope = origin + '/necronaut-voidvein/';
const handlers = new Map();
const cache = new Map();
let online = true;

runInNewContext(readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8'), {
  URL,
  Response,
  self: {
    location: { origin },
    registration: { scope },
    addEventListener: (type, handler) => handlers.set(type, handler),
  },
  caches: {
    open: async () => ({
      put: async (request, response) => cache.set(request.url, response),
      match: async request => cache.get(request.url),
    }),
  },
  fetch: async () => {
    if (!online) throw new TypeError('Offline');
    return new Response('Current release');
  },
});

function serve(url, method = 'GET') {
  let response;
  handlers.get('fetch')({
    request: { url, method },
    respondWith: value => { response = value; },
  });
  return response;
}

const assets = [scope, scope + 'apple-touch-icon.png'];
for (const url of assets) {
  assert.equal(await (await serve(url)).text(), 'Current release');
}

online = false;
for (const url of assets) {
  assert.equal(await (await serve(url)).text(), 'Current release');
}
assert.equal((await serve(scope + 'icon-512.png')).status, 503);
assert.equal(serve(origin + '/apple-touch-icon.png'), undefined);
assert.equal(serve(scope + 'api/leaderboard'), undefined);
assert.equal(serve(scope, 'POST'), undefined);
assert.equal(serve('https://other.example/necronaut-voidvein/'), undefined);
