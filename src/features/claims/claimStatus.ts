import type { ChipProps } from "@mui/material";
import type { ClaimStatus } from "./api";

export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  active: "Ждёт гостя",
  redeemed: "Использован",
  cancelled: "Отменён",
  expired: "Истёк",
};

export const CLAIM_STATUS_COLOR: Record<ClaimStatus, ChipProps["color"]> = {
  active: "info",
  redeemed: "success",
  cancelled: "default",
  expired: "warning",
};

export const CLAIM_STATUSES: ClaimStatus[] = ["active", "redeemed", "cancelled", "expired"];
