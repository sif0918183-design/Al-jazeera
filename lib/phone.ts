/** Normalizes Sudanese phone numbers to E.164 (+249XXXXXXXXX). */
export function normalizeSudanesePhone(input: string): string | null {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');

  let local: string | null = null;
  if (digits.startsWith('249') && digits.length === 12) local = digits.slice(3);
  else if (digits.startsWith('00249') && digits.length === 14) local = digits.slice(5);
  else if (digits.startsWith('0') && digits.length === 10) local = digits.slice(1);
  else if (digits.length === 9) local = digits;

  if (!local || !/^[1-9]\d{8}$/.test(local)) return null;
  return `+249${local}`;
}

export function formatPhone(value: string): string {
  const normalized = normalizeSudanesePhone(value);
  if (!normalized) return value;
  const local = normalized.slice(4);
  return `+249 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
}
