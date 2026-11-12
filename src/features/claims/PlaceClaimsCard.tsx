import { MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, type GridPaginationModel } from "@mui/x-data-grid";
import { ruRU as gridRuRU } from "@mui/x-data-grid/locales";
import { useState } from "react";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import type { ClaimStatus } from "./api";
import { CLAIM_STATUS_LABEL, CLAIM_STATUSES } from "./claimStatus";
import { buildClaimColumns } from "./columns";
import { useClaimsList } from "./queries";

const columns = buildClaimColumns();

/** Who took the place's discount codes and boxes, and whether they were used. */
export function PlaceClaimsCard({ placeId }: { placeId: string }) {
  const [status, setStatus] = useState<ClaimStatus | "">("");
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });

  const { data, isFetching, error } = useClaimsList({
    placeId,
    status: status || undefined,
    limit: paginationModel.pageSize,
    offset: paginationModel.page * paginationModel.pageSize,
  });

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{ mb: 2, alignItems: "center", justifyContent: "space-between" }}
      >
        <div>
          <Typography variant="h6">Брони и коды</Typography>
          <Typography variant="body2" color="text.secondary">
            Кто взял код скидки или забронировал бокс и воспользовался ли им.
          </Typography>
        </div>
        <TextField
          select
          size="small"
          label="Статус"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ClaimStatus | "");
            setPaginationModel((current) => ({ ...current, page: 0 }));
          }}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">Любой статус</MenuItem>
          {CLAIM_STATUSES.map((value) => (
            <MenuItem key={value} value={value}>
              {CLAIM_STATUS_LABEL[value]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ErrorAlert error={error} />

      <DataGrid
        columns={columns}
        rows={data?.items ?? []}
        rowCount={data?.meta.total ?? 0}
        loading={isFetching}
        paginationMode="server"
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        pageSizeOptions={[10, 20, 50]}
        rowHeight={56}
        disableColumnMenu
        disableRowSelectionOnClick
        localeText={{
          ...gridRuRU.components.MuiDataGrid.defaultProps.localeText,
          noRowsLabel: "Пока никто не брал скидки и боксы этого заведения",
        }}
        sx={{ border: 0 }}
      />
    </Paper>
  );
}
