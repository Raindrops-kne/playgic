import { STORAGE_PREFIX } from '../../data/site';
import { playSound } from '../../components/game-ui/SoundManager';
import { readStorage, writeStorage } from '../../utils/addons/storage';

export type ThemeName = 'light' | 'dark';

const THEME_KEY = 'theme';

const MOON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M16 3.2A8.2 8.2 0 1 0 20.8 16 6.6 6.6 0 0 1 16 3.2z" fill="currentColor"></path></svg>';
const SUN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"></circle><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"></path></svg>';

export function readTheme(): ThemeName {
  return readStorage(STORAGE_PREFIX, THEME_KEY) === 'dark' ? 'dark' : 'light';
}

export function writeTheme(theme: ThemeName): void {
  writeStorage(STORAGE_PREFIX, THEME_KEY, theme);
  document.dispatchEvent(new CustomEvent('playgic-theme', { detail: theme }));
}

export function paintTheme(theme: ThemeName = readTheme()): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#1c1917' : '#FAF8F5');
  const dark = theme === 'dark';
  for (const button of document.querySelectorAll<HTMLButtonElement>('.theme-toggle')) {
    button.setAttribute('aria-pressed', dark ? 'true' : 'false');
    button.setAttribute('aria-label', dark ? 'ライトモードにする' : 'ダークモードにする');
    if (button.classList.contains('nav-btn')) button.textContent = dark ? 'ライト' : 'ダーク';
    if (button.classList.contains('cabinet-icon')) button.innerHTML = dark ? SUN : MOON;
  }
}

export function bindThemeToggles(): void {
  paintTheme();
  for (const button of document.querySelectorAll<HTMLButtonElement>('.theme-toggle')) {
    if (button.dataset.bound === '1') continue;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      const next: ThemeName = readTheme() === 'dark' ? 'light' : 'dark';
      writeTheme(next);
      paintTheme(next);
      playSound('click');
    });
  }
}
