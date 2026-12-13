import { api } from "../../api/client";
import { unwrap, unwrapVoid } from "../../api/envelope";
import type { components } from "../../api/schema.gen";

export type Cashier = components["schemas"]["Cashier"];

export function fetchCashiers(placeId: string) {
  return unwrap<Cashier[]>(api.GET("/manage/places/{id}/cashiers", { params: { path: { id: placeId } } }));
}

export function addCashier(placeId: string, email: string) {
  return unwrap<Cashier>(
    api.POST("/manage/places/{id}/cashiers", { params: { path: { id: placeId } }, body: { email } }),
  );
}

export function removeCashier(placeId: string, userId: string) {
  return unwrapVoid(
    api.DELETE("/manage/places/{id}/cashiers/{userId}", { params: { path: { id: placeId, userId } } }),
  );
}
