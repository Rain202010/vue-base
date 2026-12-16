/** 手机号展示脱敏，保留前三位和后四位。 */
export function maskPhone(value?: null | number | string) {
  const text = String(value ?? '');
  if (!text) return '-';
  if (text.length <= 7) return `${text.slice(0, 2)}****${text.slice(-2)}`;
  return `${text.slice(0, 3)}****${text.slice(-4)}`;
}

/** 身份证号展示脱敏，保留前四位和后四位。 */
export function maskIdCard(value?: null | number | string) {
  const text = String(value ?? '');
  if (!text) return '-';
  if (text.length <= 8) return `${text.slice(0, 2)}****${text.slice(-2)}`;
  return `${text.slice(0, 4)}${'*'.repeat(text.length - 8)}${text.slice(-4)}`;
}
