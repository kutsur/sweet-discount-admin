/**
 * Defaults the city form fills in from the country code. A country listed without a
 * time zone spans several (Russia, Kazakhstan): the admin picks the city's zone.
 */
const REGION_DEFAULTS: Record<string, { currency: string; timeZone?: string }> = {
  BY: { currency: "BYN", timeZone: "Europe/Minsk" },
  RU: { currency: "RUB" },
  KZ: { currency: "KZT" },
  UA: { currency: "UAH", timeZone: "Europe/Kyiv" },
  PL: { currency: "PLN", timeZone: "Europe/Warsaw" },
  LT: { currency: "EUR", timeZone: "Europe/Vilnius" },
  LV: { currency: "EUR", timeZone: "Europe/Riga" },
  EE: { currency: "EUR", timeZone: "Europe/Tallinn" },
  DE: { currency: "EUR", timeZone: "Europe/Berlin" },
  GE: { currency: "GEL", timeZone: "Asia/Tbilisi" },
  AM: { currency: "AMD", timeZone: "Asia/Yerevan" },
  RS: { currency: "RSD", timeZone: "Europe/Belgrade" },
};

export function regionDefaults(countryCode: string): { currency?: string; timeZone?: string } {
  return REGION_DEFAULTS[countryCode.trim().toUpperCase()] ?? {};
}

/** Every IANA zone the browser knows, for the time-zone picker. */
export function timeZoneOptions(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return [...new Set(Object.values(REGION_DEFAULTS).flatMap((region) => region.timeZone ?? []))];
  }
}

/** "Asia/Yekaterinburg" → "Asia/Yekaterinburg (UTC+5)" at today's date. */
export function timeZoneLabel(zone: string): string {
  try {
    const offset = new Intl.DateTimeFormat("ru-RU", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((part) => part.type === "timeZoneName")?.value;
    return offset ? `${zone} (${offset.replace("GMT", "UTC")})` : zone;
  } catch {
    return zone;
  }
}
