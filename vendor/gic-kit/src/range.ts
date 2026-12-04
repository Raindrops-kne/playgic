export function formatRangeValue(value: number, step: string): string {
  const decimals = (step.split('.')[1] ?? '').length;
  const fixed = value.toFixed(decimals);
  return decimals === 0 ? String(Math.round(value)) : fixed.replace(/\.?0+$/, '');
}

export function bindLinkedRanges(form: HTMLFormElement): void {
  for (const slider of form.querySelectorAll<HTMLInputElement>('input[type="range"][data-range-for]')) {
    slider.addEventListener('input', () => {
      const id = slider.dataset.rangeFor;
      if (!id) return;
      const target = form.querySelector<HTMLInputElement>(`#${CSS.escape(id)}`);
      if (!target) return;
      target.value = formatRangeValue(Number(slider.value), slider.step || '1');
    });
  }
}

export function syncLinkedRanges(form: HTMLFormElement): void {
  for (const slider of form.querySelectorAll<HTMLInputElement>('input[type="range"][data-range-for]')) {
    const id = slider.dataset.rangeFor;
    if (!id) continue;
    const target = form.querySelector<HTMLInputElement>(`#${CSS.escape(id)}`);
    if (!target) continue;
    const value = Number(target.value);
    if (!Number.isFinite(value)) continue;
    const min = Number(slider.min);
    const max = Number(slider.max);
    const clamped = Math.min(max, Math.max(min, value));
    if (Number(slider.value) !== clamped) slider.value = String(clamped);
  }
}

export function bindSliderFields(root: ParentNode = document): void {
  for (const slider of root.querySelectorAll<HTMLInputElement>('input[type="range"][data-range-for]')) {
    const id = slider.dataset.rangeFor;
    if (!id) continue;
    const target = document.querySelector<HTMLInputElement>(`#${CSS.escape(id)}`);
    if (!target || target.dataset.rangeBound === '1') continue;
    target.dataset.rangeBound = '1';
    slider.addEventListener('input', () => {
      target.value = formatRangeValue(Number(slider.value), slider.step || '1');
      target.dispatchEvent(new Event('input', { bubbles: true }));
    });
    target.addEventListener('input', () => {
      const next = Number(target.value);
      if (!Number.isFinite(next)) return;
      const min = Number(slider.min);
      const max = Number(slider.max);
      const clamped = Math.min(max, Math.max(min, next));
      if (Number(slider.value) !== clamped) slider.value = String(clamped);
    });
  }
}
