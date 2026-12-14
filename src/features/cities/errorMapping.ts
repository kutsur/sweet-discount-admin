import { matchField, type FieldKeywords } from "../../lib/formErrors";

export type CityFormField =
  | "name"
  | "slug"
  | "country_code"
  | "time_zone"
  | "currency_code"
  | "privacy_url"
  | "terms_url"
  | "lat"
  | "lon"
  | "manager_ids";

const FIELD_KEYWORDS: FieldKeywords<CityFormField> = [
  ["slug", ["slug"]],
  ["manager_ids", ["manager_ids", "manager"]],
  ["lat", ["lat", "latitude"]],
  ["lon", ["lon", "longitude"]],
  ["time_zone", ["time_zone"]],
  ["currency_code", ["currency_code", "currency"]],
  ["privacy_url", ["privacy_url"]],
  ["terms_url", ["terms_url"]],
  ["country_code", ["country_code", "country"]],
  ["name", ["name"]],
];

export function matchFormField(message: string): CityFormField | undefined {
  return matchField(message, FIELD_KEYWORDS);
}
