/**
 * Đăng ký Service Worker hỗ trợ PWA, Offline Caching và thông báo cập nhật cho Web-GVCN
 */
export const PWA_UPDATE_AVAILABLE_EVENT = 'web-gvcn:pwa-update-available';

let pendingWaitingWorker: ServiceWorker | null = null;

export function notifyPwaUpdateAvailable(worker?: ServiceWorker | null) {
  if (worker) {
    pendingWaitingWorker = worker;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PWA_UPDATE_AVAILABLE_EVENT));
  }
}

export function applyPwaUpdate() {
  if (typeof window === 'undefined') return;

  if (pendingWaitingWorker) {
    let reloaded = false;
    const triggerReload = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', triggerReload, { once: true });
    }

    pendingWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
    pendingWaitingWorker = null;

    // Fallback đảm bảo luôn tải lại nếu controllerchange không bắn
    window.setTimeout(triggerReload, 800);
    return;
  }

  window.location.reload();
}

export function registerServiceWorker() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (registration.waiting && navigator.serviceWorker.controller) {
            notifyPwaUpdateAvailable(registration.waiting);
          }

          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (installingWorker) {
              installingWorker.onstatechange = () => {
                if (installingWorker.state === 'installed') {
                  if (navigator.serviceWorker.controller) {
                    notifyPwaUpdateAvailable(registration.waiting || installingWorker);
                  }
                }
              };
            }
          };
        })
        .catch((error) => {
          console.warn('[PWA] Lỗi đăng ký Service Worker:', error);
        });
    });
  }
}

export function unregisterServiceWorker() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.unregister();
      })
      .catch((error) => {
        console.error(error.message);
      });
  }
}
