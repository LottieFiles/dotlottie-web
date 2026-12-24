// A service worker for the page of the script demos only. Scripts share their work between
// threads where a page is cross-origin isolated, which takes two headers. GitHub Pages cannot
// send any, so this adds them.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;

  event.respondWith(
    fetch(request).then((response) => {
      // One from another origin that cannot be read is passed on as it is.
      if (response.status === 0) return response;

      const headers = new Headers(response.headers);
      headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp');

      return new Response(response.body, { headers, status: response.status, statusText: response.statusText });
    }),
  );
});
