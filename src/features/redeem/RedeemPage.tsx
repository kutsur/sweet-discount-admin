import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Alert, Box, Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../api/client";
import { unwrap } from "../../api/envelope";
import { PageHeader } from "../../components/layout/PageHeader";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import { formatDate } from "../../lib/formatDate";
import type { VenueClaim } from "../claims/api";
import { CLAIM_STATUS_COLOR, CLAIM_STATUS_LABEL } from "../claims/claimStatus";
import { formatMinor } from "../discounts/money";
import { COMPLETE, formatCodeInput } from "./codeInput";

function offerValue(claim: VenueClaim): string {
  const { offer } = claim;
  if (claim.kind === "percent_off") return `−${offer.percent_off ?? 0}%`;
  return `${formatMinor(offer.price_minor ?? 0)} ${offer.currency_code ?? ""}`.trim();
}

/**
 * The till's side, for a counter with a computer or a tablet: type the code from the
 * guest's screen, see what it is, hand it over. Codes are never listed here — the guest
 * shows theirs, so a box can't be handed over without the guest.
 */
export function RedeemPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [claim, setClaim] = useState<VenueClaim | null>(null);
  const [done, setDone] = useState(false);

  const lookup = useMutation({
    mutationFn: (value: string) =>
      unwrap<VenueClaim>(api.GET("/manage/claims/lookup", { params: { query: { code: value } } })),
    onSuccess: (found) => {
      setClaim(found);
      setDone(false);
    },
  });

  const redeem = useMutation({
    mutationFn: (target: VenueClaim) =>
      unwrap<VenueClaim>(
        api.POST("/manage/claims/{id}/redeem", { params: { path: { id: target.id } }, body: { code } }),
      ),
    onSuccess: (redeemed) => {
      setClaim(redeemed);
      setDone(true);
      void queryClient.invalidateQueries({ queryKey: ["claims"] });
      void queryClient.invalidateQueries({ queryKey: ["visitStats"] });
    },
  });

  const find = (value: string) => {
    if (!COMPLETE.test(value) || lookup.isPending) return;
    redeem.reset();
    lookup.mutate(value);
  };

  const onChange = (raw: string) => {
    const next = formatCodeInput(raw);
    setCode(next);
    setClaim(null);
    setDone(false);
    lookup.reset();
    redeem.reset();
    if (COMPLETE.test(next)) find(next);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    find(code);
  };

  const next = () => {
    setCode("");
    setClaim(null);
    setDone(false);
    lookup.reset();
    redeem.reset();
  };

  const isBox = claim?.kind === "surprise_box";

  return (
    <Box sx={{ maxWidth: 560 }}>
      <PageHeader title="Выдача по коду" subtitle="Попросите гостя открыть код в приложении и введите его." />

      <Stack spacing={2}>
        <Paper component="form" onSubmit={onSubmit} sx={{ p: { xs: 2, sm: 3 } }}>
          <TextField
            value={code}
            onChange={(event) => onChange(event.target.value)}
            placeholder="BR-7342"
            fullWidth
            autoFocus
            autoComplete="off"
            slotProps={{
              htmlInput: {
                maxLength: 7,
                "aria-label": "Код гостя",
                style: { textAlign: "center", fontSize: 32, letterSpacing: 6, fontWeight: 700 },
              },
            }}
            helperText="Две буквы и четыре цифры — поиск начнётся сам"
          />
        </Paper>

        <ErrorAlert error={lookup.error} />

        {claim && (
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={1.5}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ justifyContent: "space-between", alignItems: "flex-start" }}
              >
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {claim.place.name}
                  </Typography>
                  <Typography variant="h6">{claim.offer.title}</Typography>
                </Box>
                <Typography variant="h5">{offerValue(claim)}</Typography>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
                <Chip
                  size="small"
                  label={CLAIM_STATUS_LABEL[claim.status]}
                  color={CLAIM_STATUS_COLOR[claim.status]}
                />
                <Typography variant="body2" color="text.secondary">
                  Гость: {claim.user.display_name || claim.user.email}
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {isBox && claim.pickup
                  ? `Выдача ${claim.pickup.starts_at}–${claim.pickup.ends_at}`
                  : `Действует до ${formatDate(claim.expires_at)}`}
              </Typography>

              {done ? (
                <Alert icon={<CheckCircleIcon />} severity="success">
                  {isBox ? "Бокс выдан." : "Скидка применена."} Гость увидит это в приложении.
                </Alert>
              ) : (
                claim.status === "active" && (
                  <Button
                    variant="contained"
                    size="large"
                    disabled={redeem.isPending}
                    onClick={() => redeem.mutate(claim)}
                  >
                    {isBox ? "Выдать бокс" : "Применить скидку"}
                  </Button>
                )
              )}
              <ErrorAlert error={redeem.error} />
              <Button onClick={next}>Следующий код</Button>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}
