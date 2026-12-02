export function boot(mount: (root: HTMLElement) => void): void {
  const run = () => {
    const root = document.getElementById('game-root');
    if (!root || root.dataset.booted === '1') return;
    root.dataset.booted = '1';
    mount(root);
  };
  run();
  document.addEventListener('astro:page-load', run);
}
