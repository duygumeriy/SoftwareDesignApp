/**
 * Format passenger counts for display (e.g. 1.234.567)
 */
export function formatPassengerCount(value: number): string {
  if (value < 0 || !Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('tr-TR');
}

/**
 * Format hour (0-23) as "HH:00"
 */
export function formatHourLabel(hour: number): string {
  const h = Math.max(0, Math.min(23, Math.floor(hour)));
  return `${String(h).padStart(2, '0')}:00`;
}
