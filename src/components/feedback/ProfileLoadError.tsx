import CloudOffIcon from "@mui/icons-material/CloudOff";
import { Box, Button, Stack, Typography } from "@mui/material";
import { ErrorAlert } from "./ErrorAlert";

/**
 * The profile (and with it the role) did not load — the API is down for a deploy, rate
 * limited, or offline. The session is still there, so this offers a retry instead of
 * pretending the user has no access.
 */
export function ProfileLoadError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
      <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", maxWidth: 360 }}>
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "action.hover",
            color: "text.secondary",
          }}
        >
          <CloudOffIcon />
        </Box>
        <Typography variant="h5">Не удалось загрузить профиль</Typography>
        <ErrorAlert error={error} />
        <Button variant="contained" onClick={onRetry} disabled={retrying}>
          {retrying ? "Загружаем…" : "Повторить"}
        </Button>
      </Stack>
    </Box>
  );
}
