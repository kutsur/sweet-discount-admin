import type { ListClaimsParams } from "./api";

export const claimsKeys = {
  all: ["claims"] as const,
  lists: () => [...claimsKeys.all, "list"] as const,
  list: (params: ListClaimsParams) => [...claimsKeys.lists(), params] as const,
};
