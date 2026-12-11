// Web-GVCN Service Worker - Offline Caching Engine
const CACHE_NAME = 'web-gvcn-shell-v2';

// Danh sách tài nguyên tĩnh thiết yếu (App Shell)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/favicon-32.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/logo-truong-thcs-Tan-Hai.webp',
  '/icon-phong-hoc.webp'
];

// 1. Cài đặt Service Worker (Install)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Không thể tải trước một số tài nguyên tĩnh:', err);
      });
    })
  );
  self.skipWaiting();
});

// 2. Kích hoạt & Dọn dẹp cache cũ (Activate)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[SW] Xóa bộ nhớ đệm phiên bản cũ:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 2.1. Lắng nghe sự kiện Background Sync API (Đồng bộ ngầm khi có mạng lại)
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-offline-gvcn') {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'TRIGGER_OFFLINE_SYNC' });
        });
      })
    );
  }
});

// 2.2. Nhận lệnh kích hoạt phiên bản mới từ Toast thông báo trên giao diện
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. Xử lý yêu cầu tài nguyên (Fetch)
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Bỏ qua các giao thức không hỗ trợ (chrome-extension, non-http) hoặc request không phải GET
  if (!url.protocol.startsWith('http') || request.method !== 'GET') {
    return;
  }

  // Bỏ qua các API của Supabase hoặc dịch vụ bên ngoài để cho code ứng dụng tự xử lý offline fallback
  if (url.origin !== self.location.origin) {
    return;
  }

  // Không bao giờ cache mã nguồn phát triển của Vite khi chạy trên localhost / 127.0.0.1
  const isLocalDev =
    self.location.hostname === 'localhost' ||
    self.location.hostname === '127.0.0.1';
  const isViteDevResource =
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.searchParams.has('t') ||
    url.searchParams.has('v');

  if (isLocalDev && isViteDevResource) {
    return;
  }

  // A. Điều hướng trang (HTML Navigation - SPA Routes: /attendance, /points, /students, etc.)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedIndex = await cache.match('/index.html') || await cache.match('/');
        return cachedIndex || new Response('Web-GVCN đang ở chế độ ngoại tuyến.', {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      })
    );
    return;
  }

  // B. Tài nguyên tĩnh đã đóng gói (JS, CSS, Ảnh, Font chữ) -> Stale-While-Revalidate (chỉ dùng cho Production)
  const isStaticAsset =
    !isLocalDev &&
    (url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/icons/') ||
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.webp') ||
      url.pathname.endsWith('.jpg') ||
      url.pathname.endsWith('.png') ||
      url.pathname.endsWith('.svg') ||
      url.pathname.endsWith('.woff2'));

  if (isStaticAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // C. Mặc định: Network first
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
