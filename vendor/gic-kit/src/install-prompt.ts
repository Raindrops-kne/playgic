interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function bindInstallPrompt(dismissKey: string): void {
  const root = document.getElementById('install-prompt');
  const iosNote = document.getElementById('install-ios');
  const action = document.getElementById('install-action');
  const dismiss = document.getElementById('install-dismiss');
  let deferredPrompt: BeforeInstallPromptEvent | null = null;

  function readDismissed(): boolean {
    try {
      return localStorage.getItem(dismissKey) === '1';
    } catch {
      return false;
    }
  }

  function rememberDismissed(): void {
    try {
      localStorage.setItem(dismissKey, '1');
    } catch {
      // 保存できない端末では、この表示のあいだだけ閉じる。
    }
  }

  function isStandalone(): boolean {
    const display = window.matchMedia('(display-mode: standalone)').matches;
    const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
    return display || navigatorWithStandalone.standalone === true;
  }

  function isIos(): boolean {
    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function hidePrompt(): void {
    root?.classList.add('hidden');
    root?.setAttribute('hidden', '');
  }

  function showPrompt(): void {
    root?.classList.remove('hidden');
    root?.removeAttribute('hidden');
  }

  if (root && action && dismiss && !isStandalone() && !readDismissed()) {
    if (isIos()) {
      iosNote?.classList.remove('hidden');
      showPrompt();
    }

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPromptEvent;
      iosNote?.classList.add('hidden');
      action.classList.remove('hidden');
      action.classList.add('inline-flex');
      showPrompt();
    });

    action.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice.outcome === 'accepted') hidePrompt();
    });

    dismiss.addEventListener('click', () => {
      rememberDismissed();
      hidePrompt();
    });

    window.addEventListener('appinstalled', () => {
      hidePrompt();
    });
  }
}
