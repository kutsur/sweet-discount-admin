import { Box, Paper, Stack, Tab, Tabs, Typography } from "@mui/material";
import { useState } from "react";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import { NAVY } from "../../theme/theme";
import { CodeLoginForm } from "./CodeLoginForm";
import { PasswordLoginForm } from "./PasswordLoginForm";

type Mode = "code" | "password";

export function LoginPage() {
  const [mode, setMode] = useState<Mode>("code");
  const [error, setError] = useState<unknown>(null);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: `radial-gradient(circle at 20% 20%, ${NAVY} 0%, #0f1822 55%, #0a1119 100%)`,
        p: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 5 },
          width: 400,
          maxWidth: "100%",
          border: "none",
          boxShadow: "0 24px 64px rgba(0,0,0,0.35)",
        }}
      >
        <Stack spacing={0.5} sx={{ alignItems: "center", mb: 3 }}>
          <Box component="img" src="/favicon.svg" alt="" sx={{ width: 40, height: 38, mb: 1.5 }} />
          <Typography variant="h5">Sweet Discount</Typography>
          <Typography variant="body2" color="text.secondary">
            Вход в панель управления
          </Typography>
        </Stack>

        <Tabs
          value={mode}
          onChange={(_event, next: Mode) => {
            setMode(next);
            setError(null);
          }}
          variant="fullWidth"
          sx={{ mb: 3 }}
        >
          <Tab value="code" label="Код из письма" />
          <Tab value="password" label="Пароль" />
        </Tabs>

        <ErrorAlert error={error} />

        {mode === "code" ? <CodeLoginForm onError={setError} /> : <PasswordLoginForm onError={setError} />}
      </Paper>
    </Box>
  );
}
