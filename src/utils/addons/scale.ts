export interface ScaleSpec {
  multiplier: number;
  resultTemplate: string;
}

export interface PersonalScaleSpec {
  basis: string;
  multiplier: number;
  template: string;
}

export function evaluateScale(scale: Pick<ScaleSpec, 'multiplier'>, input: number): number {
  if (!Number.isFinite(input) || !Number.isFinite(scale.multiplier)) {
    throw new Error('換算の入力が数値ではありません');
  }
  const value = input * scale.multiplier;
  if (!Number.isFinite(value)) {
    throw new Error('換算結果が数値になりません');
  }
  return value;
}

export function formatScaleNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Math.round(value * 10000) / 10000;
  const whole = Math.abs(rounded - Math.round(rounded)) < 1e-9;
  const text = whole ? String(Math.round(rounded)) : String(rounded);
  const negative = text.startsWith('-');
  const unsigned = negative ? text.slice(1) : text;
  const [intPart, fraction] = unsigned.split('.');
  const grouped = (intPart ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const body = fraction ? `${grouped}.${fraction}` : grouped;
  return negative ? `-${body}` : body;
}

export function formatScaleResult(scale: ScaleSpec, input: number): string {
  const value = formatScaleNumber(evaluateScale(scale, input));
  const inputText = formatScaleNumber(input);
  return scale.resultTemplate.replaceAll('{value}', value).replaceAll('{input}', inputText);
}

export function personalScaleText(
  scale: PersonalScaleSpec,
  profile: Readonly<Record<string, number | undefined>>,
): string | null {
  const input = profile[scale.basis];
  if (input === undefined || !Number.isFinite(input)) return null;
  if (!scale.template.includes('{value}')) return null;
  try {
    return scale.template.replaceAll('{value}', formatScaleNumber(evaluateScale(scale, input)));
  } catch {
    return null;
  }
}
