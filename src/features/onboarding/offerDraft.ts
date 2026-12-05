import { toMinor } from "../discounts/money";
import type { NewDiscountRequest } from "./api";

/** The first offer as the quick form holds it: only what a seller fills in on the spot. */
export interface OfferDraft {
  enabled: boolean;
  kind: "percent_off" | "surprise_box";
  title: string;
  percent: string;
  price: string;
  originalPrice: string;
  dailyQuantity: string;
  pickupFrom: string;
  pickupUntil: string;
}

export const EMPTY_OFFER: OfferDraft = {
  enabled: true,
  kind: "percent_off",
  title: "",
  percent: "",
  price: "",
  originalPrice: "",
  dailyQuantity: "3",
  pickupFrom: "20:00",
  pickupUntil: "21:00",
};

const WEEK = [1, 2, 3, 4, 5, 6, 7];

function parseNumber(value: string): number {
  return Number(value.trim().replace(",", "."));
}

export type OfferField = "title" | "percent" | "price" | "originalPrice" | "dailyQuantity" | "pickup";

/** Client-side checks the seller can fix before sending; the server checks the rest. */
export function offerDraftErrors(draft: OfferDraft): Partial<Record<OfferField, string>> {
  if (!draft.enabled) return {};
  const errors: Partial<Record<OfferField, string>> = {};
  if (!draft.title.trim()) errors.title = "Укажите название акции";

  if (draft.kind === "percent_off") {
    const percent = parseNumber(draft.percent);
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) errors.percent = "От 1 до 100%";
    return errors;
  }

  const price = parseNumber(draft.price);
  if (!(price > 0)) errors.price = "Укажите цену бокса";
  if (draft.originalPrice.trim()) {
    const original = parseNumber(draft.originalPrice);
    if (!(original > price)) errors.originalPrice = "Должна быть больше цены бокса";
  }
  const quantity = parseNumber(draft.dailyQuantity);
  if (!Number.isInteger(quantity) || quantity < 0) errors.dailyQuantity = "Целое число, 0 или больше";
  if (!draft.pickupFrom || !draft.pickupUntil || draft.pickupFrom === draft.pickupUntil) {
    errors.pickup = "Укажите время выдачи";
  }
  return errors;
}

/**
 * The API body of the first offer. A discount runs whenever the venue is open; a box is
 * picked up in one window every day. Both are edited in full later on the offer's page.
 */
export function offerDraftToRequest(draft: OfferDraft): NewDiscountRequest | null {
  if (!draft.enabled) return null;
  const title = draft.title.trim();

  if (draft.kind === "percent_off") {
    return { kind: "percent_off", title, percent_off: parseNumber(draft.percent), schedule: [] };
  }

  return {
    kind: "surprise_box",
    title,
    price_minor: toMinor(parseNumber(draft.price)),
    original_price_minor: draft.originalPrice.trim() ? toMinor(parseNumber(draft.originalPrice)) : null,
    daily_quantity: parseNumber(draft.dailyQuantity),
    schedule: WEEK.map((weekday) => ({
      weekday,
      starts_at: draft.pickupFrom,
      ends_at: draft.pickupUntil === "00:00" ? "24:00" : draft.pickupUntil,
    })),
  };
}

/** A 422 about the offer, rather than the place or the owner. */
export function isOfferError(raw: string): boolean {
  return /title|percent_off|price_minor|daily_quantity|schedule|currency_code|kind|starts_on|ends_on/.test(
    raw,
  );
}
