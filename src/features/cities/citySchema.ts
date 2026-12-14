import { z } from "zod";
import { latitudeSchema, longitudeSchema } from "../../lib/geo";

/** An optional http(s) link to one of the city's legal documents; empty means none. */
const legalUrlSchema = z
  .string()
  .trim()
  .max(500, "Не длиннее 500 символов")
  .refine((value) => value === "" || /^https?:\/\/\S+$/.test(value), "Ссылка вида https://…");

/** Empty legal links go to the API as null: none of the city's own. */
export function withLegalNulls<T extends { privacy_url: string; terms_url: string }>(values: T) {
  return { ...values, privacy_url: values.privacy_url || null, terms_url: values.terms_url || null };
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const cityFormSchema = z.object({
  name: z.string().min(1, "Укажите название"),
  slug: z.string().regex(SLUG_PATTERN, "Только латинские буквы, цифры и одиночные дефисы, например gomel"),
  country_code: z
    .string()
    .min(2, "Код страны — две буквы")
    .max(2, "Код страны — две буквы")
    .transform((value) => value.toUpperCase()),
  time_zone: z.string().min(1, "Выберите часовой пояс"),
  currency_code: z
    .string()
    .regex(/^[A-Za-z]{3}$/, "Код валюты — три буквы, например RUB")
    .transform((value) => value.toUpperCase()),
  privacy_url: legalUrlSchema,
  terms_url: legalUrlSchema,
  lat: latitudeSchema,
  lon: longitudeSchema,
});

export type CityFormValues = z.infer<typeof cityFormSchema>;
