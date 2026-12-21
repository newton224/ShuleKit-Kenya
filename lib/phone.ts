/**
 * Normalises a Kenyan mobile number to the 2547XXXXXXXX / 2541XXXXXXXX format
 * that Safaricom Daraja and our database expect. Returns null when invalid.
 * Accepts: 0712 345 678, 0112345678, +254712345678, 254712345678, 712345678.
 */
export function normalizeKenyanPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return null;

  let national: string;
  if (digits.startsWith("254")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else national = digits;

  // Kenyan mobile numbers: 7XXXXXXXX or 1XXXXXXXX (9 digits after the country code).
  if (!/^[71]\d{8}$/.test(national)) return null;
  return `254${national}`;
}
