import { api } from "../../api/client";
import { unwrapPage } from "../../api/envelope";
import type { components } from "../../api/schema.gen";

export type VenueClaim = components["schemas"]["VenueClaim"];
export type ClaimStatus = components["schemas"]["ClaimStatus"];

export interface ListClaimsParams {
  limit: number;
  offset: number;
  placeId?: string;
  status?: ClaimStatus;
}

// Scoped server-side like discounts: an admin sees every claim, a manager those of
// their cities, an owner those of their places (with guests' emails masked).
export function fetchClaims({ limit, offset, placeId, status }: ListClaimsParams) {
  return unwrapPage<VenueClaim>(
    api.GET("/manage/claims", {
      params: { query: { limit, offset, place_id: placeId, status } },
    }),
  );
}
