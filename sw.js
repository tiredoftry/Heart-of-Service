const CACHE_NAME = 'heart-of-service-cache-v1';

// Install event: triggered when the service worker is first registered.
self.addEventListener('install', event => {
  // We'll cache assets on the fly in the fetch handler, so we don't need to pre-cache here.
  // This approach is better for modern apps with code splitting.
  console.log('Service Worker: Installed');
});

// Activate event: triggered after the install event.
// It's a good place to clean up old caches.
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  console.log('Service Worker: Activated');
});

// Fetch event: triggered for every network request made by the page.
self.addEventListener('fetch', event => {
  // We only want to cache GET requests.
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Network first, falling back to cache strategy
  event.respondWith(
    fetch(event.request)
      .then(response => {
        // If we get a valid response, we clone it and cache it for future offline use.
        // We only cache successful responses to avoid caching errors.
        if (response && response.status === 200) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });
        }
        return response;
      })
      .catch(() => {
        // If the network request fails (e.g., user is offline),
        // we try to serve the response from the cache.
        console.log('Network failed, trying cache for:', event.request.url);
        return caches.match(event.request).then(response => {
          // If a response is found in the cache, we return it.
          // Otherwise, the request will fail as it would have without the service worker.
          return response;
        });
      })
  );
});
