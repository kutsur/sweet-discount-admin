import { Chip, Stack, Typography } from "@mui/material";
import type { GridColDef } from "@mui/x-data-grid";
import { formatDate } from "../../lib/formatDate";
import type { VenueClaim } from "./api";
import { CLAIM_STATUS_COLOR, CLAIM_STATUS_LABEL } from "./claimStatus";

const KIND_LABEL: Record<VenueClaim["kind"], string> = {
  percent_off: "Скидка",
  surprise_box: "Бокс",
};

function formatOutcome(claim: VenueClaim): string {
  switch (claim.status) {
    case "redeemed":
      return formatDate(claim.redeemed_at);
    case "cancelled":
      return formatDate(claim.cancelled_at);
    case "active":
      return `до ${formatDate(claim.expires_at)}`;
    case "expired":
      return formatDate(claim.expires_at);
  }
}

// Sort/filter are off on every column: the API filters by query params and has no sort.
export function buildClaimColumns(): GridColDef<VenueClaim>[] {
  return [
    {
      field: "user",
      headerName: "Гость",
      flex: 1,
      minWidth: 180,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Stack sx={{ justifyContent: "center", height: "100%", lineHeight: 1.3 }}>
          <Typography variant="body2">{row.user.display_name || "Без имени"}</Typography>
          <Typography variant="caption" color="text.secondary">
            {row.user.email}
          </Typography>
        </Stack>
      ),
    },
    {
      field: "offer",
      headerName: "Предложение",
      flex: 1,
      minWidth: 160,
      sortable: false,
      filterable: false,
      valueGetter: (_value, row) => `${KIND_LABEL[row.kind]} · ${row.offer.title}`,
    },
    { field: "code", headerName: "Код", width: 100, sortable: false, filterable: false },
    {
      field: "created_at",
      headerName: "Взят",
      width: 160,
      sortable: false,
      filterable: false,
      valueGetter: (_value, row) => formatDate(row.created_at),
    },
    {
      field: "status",
      headerName: "Статус",
      width: 130,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Chip size="small" label={CLAIM_STATUS_LABEL[row.status]} color={CLAIM_STATUS_COLOR[row.status]} />
      ),
    },
    {
      field: "outcome",
      headerName: "Когда",
      width: 170,
      sortable: false,
      filterable: false,
      description: "Использован, отменён или истёк — когда; для ожидающих — до какого времени действует.",
      valueGetter: (_value, row) => formatOutcome(row),
    },
  ];
}
