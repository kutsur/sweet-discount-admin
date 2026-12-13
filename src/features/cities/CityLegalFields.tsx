import { Stack, TextField, Typography } from "@mui/material";
import type { UseFormRegisterReturn } from "react-hook-form";

interface CityLegalFieldsProps {
  privacy: UseFormRegisterReturn;
  terms: UseFormRegisterReturn;
  privacyError?: string;
  termsError?: string;
  disabled?: boolean;
}

const FALLBACK_HINT = "Пусто — приложение покажет общую ссылку сервиса";

/** The city's own privacy policy and terms of use; empty falls back to the service-wide ones. */
export function CityLegalFields({
  privacy,
  terms,
  privacyError,
  termsError,
  disabled,
}: CityLegalFieldsProps) {
  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Документы для этого города</Typography>
      <TextField
        label="Политика конфиденциальности"
        placeholder="https://…"
        fullWidth
        disabled={disabled}
        error={!!privacyError}
        helperText={privacyError ?? FALLBACK_HINT}
        {...privacy}
      />
      <TextField
        label="Пользовательское соглашение"
        placeholder="https://…"
        fullWidth
        disabled={disabled}
        error={!!termsError}
        helperText={termsError ?? FALLBACK_HINT}
        {...terms}
      />
    </Stack>
  );
}
