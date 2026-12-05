/** "br7342" → "BR-7342": two letters, a dash, four digits — as the guest's screen shows it. */
export function formatCodeInput(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const letters = clean.slice(0, 2).replace(/[^A-Z]/g, "");
  const digits = clean.slice(letters.length).replace(/\D/g, "").slice(0, 4);
  return letters.length === 2 && digits ? `${letters}-${digits}` : letters + digits;
}

/** A whole code, ready to look up. */
export const COMPLETE = /^[A-Z]{2}-\d{4}$/;
