import { FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import type { OwnerDraft } from "./ownerDraft";

interface OwnerFieldsProps {
  value: OwnerDraft;
  onChange: (next: OwnerDraft) => void;
  error: string | null;
  disabled?: boolean;
}

/** Who runs the venue: their email becomes their sign-in — no password to hand over. */
export function OwnerFields({ value, onChange, error, disabled }: OwnerFieldsProps) {
  const set = <K extends keyof OwnerDraft>(key: K, next: OwnerDraft[K]) =>
    onChange({ ...value, [key]: next });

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
        label="Подключить собственника"
      />
      {value.enabled && (
        <>
          <TextField
            label="Почта собственника"
            type="email"
            inputMode="email"
            autoComplete="off"
            fullWidth
            disabled={disabled}
            value={value.email}
            onChange={(event) => set("email", event.target.value)}
            error={!!error}
            helperText={
              error ?? "Собственник войдёт в приложение по коду из письма на эту почту — пароль не нужен"
            }
          />
          <TextField
            label="Имя собственника"
            fullWidth
            disabled={disabled}
            value={value.displayName}
            onChange={(event) => set("displayName", event.target.value)}
            helperText="Необязательно"
          />
          <Typography variant="body2" color="text.secondary">
            Если у этой почты уже есть аккаунт гостя, он станет аккаунтом собственника.
          </Typography>
        </>
      )}
    </Stack>
  );
}
