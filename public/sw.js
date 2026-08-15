/* コミケ出展マップのサービスワーカー。会場ではネットワークが繋がらないことが多いので、
   一度開いたらオフラインでも起動できるようにする。 */
const CACHE = 'comiket-map-v1'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

/** 取得できたら次回のためにキャッシュしておく */
async function store(request, response) {
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

/** ページ遷移はまず通信、駄目ならキャッシュしたシェルを返す */
async function handleNavigation(request) {
  try {
    return await store(request, await fetch(request))
  } catch {
    const cache = await caches.open(CACHE)
    return (await cache.match(request)) ?? (await cache.match('./index.html')) ?? Response.error()
  }
}

/** アセットはキャッシュ優先。裏で更新を取りにいく */
async function handleAsset(request) {
  const cached = await caches.match(request)
  const fresh = fetch(request)
    .then((response) => store(request, response))
    .catch(() => cached)
  return cached ?? fresh
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(request.mode === 'navigate' ? handleNavigation(request) : handleAsset(request))
})
