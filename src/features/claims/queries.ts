import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchClaims, type ListClaimsParams } from "./api";
import { claimsKeys } from "./queryKeys";

/** Claims change at the till while the page is open, so the list refreshes itself. */
const REFRESH_MS = 30_000;

export function useClaimsList(params: ListClaimsParams) {
  return useQuery({
    queryKey: claimsKeys.list(params),
    queryFn: () => fetchClaims(params),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}
