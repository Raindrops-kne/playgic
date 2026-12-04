export type ServiceWorkerMode = 'register-production' | 'playgic';

export function bindServiceWorker(production: boolean, mode: ServiceWorkerMode = 'register-production'): void {
  if (!('serviceWorker' in navigator)) return;
  if (mode === 'register-production') {
    if (!production) return;
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js');
    });
    return;
  }
  if (production) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      window.location.reload();
    });
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registration) => registration.update());
    });
    return;
  }
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    const controlled = Boolean(navigator.serviceWorker.controller);
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if (controlled) window.location.reload();
  });
}
