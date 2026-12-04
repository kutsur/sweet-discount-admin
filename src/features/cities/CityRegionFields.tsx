import { Autocomplete, Stack, TextField } from "@mui/material";
import { useMemo } from "react";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { timeZoneLabel, timeZoneOptions } from "./regionDefaults";

interface RegionValues {
  time_zone: string;
  currency_code: string;
}

interface CityRegionFieldsProps<T extends RegionValues> {
  control: Control<T>;
  errors: FieldErrors<T>;
  disabled?: boolean;
}

/** The city's time zone and currency: what "today" means there and what its boxes cost in. */
export function CityRegionFields<T extends RegionValues>({
  control,
  errors,
  disabled,
}: CityRegionFieldsProps<T>) {
  const zones = useMemo(() => timeZoneOptions(), []);
  // The generic form type narrows to these two fields: the controls below only touch them.
  const regionControl = control as unknown as Control<RegionValues>;
  const regionErrors = errors as FieldErrors<RegionValues>;

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
      <Controller
        control={regionControl}
        name="time_zone"
        render={({ field }) => (
          <Autocomplete
            options={zones}
            value={field.value || null}
            onChange={(_event, value) => field.onChange(value ?? "")}
            onBlur={field.onBlur}
            getOptionLabel={timeZoneLabel}
            disabled={disabled}
            sx={{ flex: 2 }}
            renderInput={(params) => (
              <TextField
                {...params}
                inputRef={field.ref}
                label="Часовой пояс"
                error={!!regionErrors.time_zone}
                helperText={
                  regionErrors.time_zone?.message ?? "По нему считаются часы работы, акции и «сегодня»"
                }
              />
            )}
          />
        )}
      />
      <Controller
        control={regionControl}
        name="currency_code"
        render={({ field }) => (
          <TextField
            label="Валюта"
            disabled={disabled}
            inputRef={field.ref}
            name={field.name}
            value={field.value}
            onBlur={field.onBlur}
            onChange={(event) => field.onChange(event.target.value.toUpperCase())}
            error={!!regionErrors.currency_code}
            helperText={
              regionErrors.currency_code?.message ?? "Код ISO 4217, например RUB. В ней цены боксов"
            }
            slotProps={{ htmlInput: { maxLength: 3 } }}
            sx={{ flex: 1 }}
          />
        )}
      />
    </Stack>
  );
}
