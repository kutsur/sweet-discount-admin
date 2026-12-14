import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addCashier, fetchCashiers, removeCashier } from "./api";

const cashierKeys = { place: (placeId: string) => ["cashiers", placeId] as const };

export function useCashiers(placeId: string) {
  return useQuery({ queryKey: cashierKeys.place(placeId), queryFn: () => fetchCashiers(placeId) });
}

export function useAddCashier(placeId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => addCashier(placeId, email),
    onSuccess: () => client.invalidateQueries({ queryKey: cashierKeys.place(placeId) }),
  });
}

export function useRemoveCashier(placeId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeCashier(placeId, userId),
    onSuccess: () => client.invalidateQueries({ queryKey: cashierKeys.place(placeId) }),
  });
}
