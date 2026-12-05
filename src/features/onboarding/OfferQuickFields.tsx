import {
  FormControlLabel,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import type { OfferDraft, OfferField } from "./offerDraft";

interface OfferQuickFieldsProps {
  value: OfferDraft;
  onChange: (next: OfferDraft) => void;
  errors: Partial<Record<OfferField, string>>;
  /** The city's currency, beside box prices. */
  currency?: string;
  disabled?: boolean;
}

/** The first offer, in as few fields as a seller needs at the counter. */
export function OfferQuickFields({ value, onChange, errors, currency, disabled }: OfferQuickFieldsProps) {
  const set = <K extends keyof OfferDraft>(key: K, next: OfferDraft[K]) =>
    onChange({ ...value, [key]: next });
  const off = disabled || !value.enabled;
  const isBox = value.kind === "surprise_box";
  const money = currency
    ? { input: { endAdornment: <InputAdornment position="end">{currency}</InputAdornment> } }
    : {};

  return (
    <Stack spacing={2}>
      <FormControlLabel
        control={
          <Switch
            checked={value.enabled}
            disabled={disabled}
            onChange={(event) => set("enabled", event.target.checked)}
          />
        }
        label="Добавить первую акцию"
      />

      {value.enabled && (
        <>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={value.kind}
            disabled={off}
            onChange={(_event, kind: OfferDraft["kind"] | null) => kind && set("kind", kind)}
          >
            <ToggleButton value="percent_off">Скидка</ToggleButton>
            <ToggleButton value="surprise_box">Сюрприз-бокс</ToggleButton>
          </ToggleButtonGroup>

          <TextField
            label="Название"
            fullWidth
            disabled={off}
            value={value.title}
            onChange={(event) => set("title", event.target.value)}
            error={!!errors.title}
            helperText={errors.title ?? (isBox ? "Например: Выпечка дня" : "Например: −20% на всё меню")}
          />

          {isBox ? (
            <>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Цена бокса"
                  inputMode="decimal"
                  disabled={off}
                  value={value.price}
                  onChange={(event) => set("price", event.target.value)}
                  error={!!errors.price}
                  helperText={errors.price ?? "Сколько платит покупатель"}
                  slotProps={money}
                  fullWidth
                />
                <TextField
                  label="Цена без скидки"
                  inputMode="decimal"
                  disabled={off}
                  value={value.originalPrice}
                  onChange={(event) => set("originalPrice", event.target.value)}
                  error={!!errors.originalPrice}
                  helperText={errors.originalPrice ?? "Необязательно"}
                  slotProps={money}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Боксов в день"
                  inputMode="numeric"
                  disabled={off}
                  value={value.dailyQuantity}
                  onChange={(event) => set("dailyQuantity", event.target.value)}
                  error={!!errors.dailyQuantity}
                  helperText={errors.dailyQuantity}
                  fullWidth
                />
                <TextField
                  label="Выдача с"
                  type="time"
                  disabled={off}
                  value={value.pickupFrom}
                  onChange={(event) => set("pickupFrom", event.target.value)}
                  error={!!errors.pickup}
                  helperText={errors.pickup ?? "Каждый день"}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
                <TextField
                  label="до"
                  type="time"
                  disabled={off}
                  value={value.pickupUntil}
                  onChange={(event) => set("pickupUntil", event.target.value)}
                  error={!!errors.pickup}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
              </Stack>
            </>
          ) : (
            <TextField
              label="Размер скидки"
              inputMode="numeric"
              disabled={off}
              value={value.percent}
              onChange={(event) => set("percent", event.target.value)}
              error={!!errors.percent}
              helperText={errors.percent ?? "Действует всё время работы заведения"}
              slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
              sx={{ maxWidth: { sm: 240 } }}
            />
          )}

          <Typography variant="body2" color="text.secondary">
            Даты, дни недели и фото акции можно настроить потом на её странице.
          </Typography>
        </>
      )}
    </Stack>
  );
}
