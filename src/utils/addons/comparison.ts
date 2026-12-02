import { formatScaleNumber } from './scale';

export interface ComparisonPoint {
  label: string;
  value: number;
  unit?: string;
}

export interface ComparisonBar {
  label: string;
  valueLabel: string;
  percent: number;
}

export function formatMeasurement(value: number, unit?: string): string {
  const formatted = formatScaleNumber(value);
  if (!unit) return formatted;
  if (unit === '%' || unit === '℃') return `${formatted}${unit}`;
  return `${formatted} ${unit}`;
}

export function comparisonBars(rows: readonly ComparisonPoint[]): ComparisonBar[] {
  const max = rows.reduce((highest, row) => Math.max(highest, Number.isFinite(row.value) ? row.value : 0), 0);
  return rows.map((row) => {
    const value = Number.isFinite(row.value) ? row.value : 0;
    return {
      label: row.label,
      valueLabel: formatMeasurement(value, row.unit),
      percent: max > 0 ? Math.round((Math.max(0, value) / max) * 1000) / 10 : 0,
    };
  });
}
