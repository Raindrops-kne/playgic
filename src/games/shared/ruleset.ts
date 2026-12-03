import { STORAGE_PREFIX } from '../../data/site';
import { readStorage, writeStorage } from '../../utils/addons/storage';

export type Ruleset = 'classic' | 'variant';

const KEY = 'ruleset';

export function readRuleset(): Ruleset {
  return readStorage(STORAGE_PREFIX, KEY) === 'variant' ? 'variant' : 'classic';
}

export function writeRuleset(ruleset: Ruleset): void {
  writeStorage(STORAGE_PREFIX, KEY, ruleset);
  document.dispatchEvent(new CustomEvent('playgic-ruleset', { detail: ruleset }));
}

export function onRuleset(listener: (ruleset: Ruleset) => void): void {
  document.addEventListener('playgic-ruleset', (event) => {
    const ruleset = (event as CustomEvent<Ruleset>).detail;
    listener(ruleset === 'variant' ? 'variant' : 'classic');
  });
}
