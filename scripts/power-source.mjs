export function sanitizePowerSource(value) {
  if (typeof value !== 'string') return 'unknown';
  const source = value.match(/^Now drawing from '(AC Power|Battery Power|UPS Power)'[ \t]*\r?$/m)?.[1];
  return source ? `Now drawing from '${source}'` : 'unknown';
}
