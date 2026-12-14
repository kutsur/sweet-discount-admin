import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Button, Stack, TextField } from "@mui/material";
import { useForm } from "react-hook-form";
import { api } from "../../api/client";
import { ApiError, toApiError } from "../../api/envelope";
import { apiErrorText } from "../../lib/apiErrorText";
import { loginSchema, type LoginFormValues } from "./loginSchema";
import { useFinishSignIn } from "./useFinishSignIn";

export function PasswordLoginForm({ onError }: { onError: (error: unknown) => void }) {
  const finish = useFinishSignIn();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginFormValues) => {
    onError(null);
    try {
      const { data, error, response } = await api.POST("/auth/login", { body: values });
      if (error || !data) {
        onError(toApiError(response, error));
        return;
      }
      await finish(data.data);
    } catch {
      onError(new ApiError(0, "network_error", apiErrorText("network_error"), null));
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack spacing={2}>
        <TextField
          label="Эл. почта"
          type="email"
          fullWidth
          autoComplete="email"
          error={!!errors.email}
          helperText={errors.email?.message}
          {...register("email")}
        />
        <TextField
          label="Пароль"
          type="password"
          fullWidth
          autoComplete="current-password"
          error={!!errors.password}
          helperText={errors.password?.message}
          {...register("password")}
        />
        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          sx={{ mt: 1 }}
          disabled={isSubmitting}
        >
          Войти
        </Button>
      </Stack>
    </Box>
  );
}
