const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function bnToEnDigits(input: string): string {
  return String(input || "").replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function isEmailIdentifier(raw: string): boolean {
  return String(raw || "").trim().includes("@");
}

/**
 * Normalizes a Bangladeshi mobile number into canonical 11-digit format (01XXXXXXXXX).
 * Returns null if the input does not look like a valid BD phone number.
 */
export function normalizeBdPhone(raw: string): string | null {
  const digits = bnToEnDigits(raw).replace(/[^0-9]/g, "");
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith("01")) {
    return digits;
  }
  if (digits.length === 13 && digits.startsWith("8801")) {
    return "0" + digits.slice(3);
  }
  if (digits.length === 10 && digits.startsWith("1")) {
    return "0" + digits;
  }
  return null;
}

export function phoneToSyntheticEmail(phone11: string): string {
  return `phone.${phone11}@bonvity.local`;
}
