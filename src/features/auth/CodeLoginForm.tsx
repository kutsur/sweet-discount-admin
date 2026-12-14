import { Box, Button, Link, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api/client";
import { ApiError, toApiError } from "../../api/envelope";
import { apiErrorText } from "../../lib/apiErrorText";
import { useFinishSignIn } from "./useFinishSignIn";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SentCode {
  email: string;
  /** Digits in the code; null when a code was already on its way and the API did not say. */
  length: number | null;
  resendAt: number;
}

const MIN_CODE = 4;
const MAX_CODE = 8;

/** retry_after_seconds of a "too soon" answer, if the API sent one. */
function retryAfter(error: ApiError): number {
  const details = error.details;
  if (details && typeof details === "object" && "retry_after_seconds" in details) {
    const value = Number((details as { retry_after_seconds: unknown }).retry_after_seconds);
    if (Number.isFinite(value)) return value;
  }
  return 60;
}

/** Seconds until `at`, ticking once a second while there are any left. */
function useSecondsUntil(at: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const left = at ? Math.max(0, Math.ceil((at - now) / 1000)) : 0;
  useEffect(() => {
    if (left === 0) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [left, now]);
  return left;
}

/**
 * Sign-in with a code sent to the email — the same as in the app. An owner signed up by
 * a manager has no password at all; staff with a password may use either way.
 */
export function CodeLoginForm({ onError }: { onError: (error: unknown) => void }) {
  const finish = useFinishSignIn();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sent, setSent] = useState<SentCode | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const resendIn = useSecondsUntil(sent?.resendAt);
  const codeComplete = sent ? (sent.length ? code.length === sent.length : code.length >= MIN_CODE) : false;

  const call = async (run: () => Promise<void>) => {
    onError(null);
    setBusy(true);
    try {
      await run();
    } catch {
      onError(new ApiError(0, "network_error", apiErrorText("network_error"), null));
    } finally {
      setBusy(false);
    }
  };

  const requestCode = (address: string) =>
    call(async () => {
      const { data, error, response } = await api.POST("/auth/email/code", { body: { email: address } });
      if (error || !data) {
        const apiError = toApiError(response, error);
        // A code is already on its way (a reload, a second tab): go on to typing it.
        if (apiError.code === "login_code_too_soon") {
          setSent((current) => ({
            email: address,
            length: current?.email === address ? current.length : null,
            resendAt: Date.now() + retryAfter(apiError) * 1000,
          }));
          return;
        }
        onError(apiError);
        return;
      }
      setSent({
        email: address,
        length: data.data.code_length,
        resendAt: Date.now() + data.data.resend_after_seconds * 1000,
      });
      setCode("");
    });

  const onRequest = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) {
      setEmailError("Введите корректный адрес почты");
      return;
    }
    setEmailError(null);
    void requestCode(address);
  };

  const onVerify = (event: FormEvent) => {
    event.preventDefault();
    if (!sent || !codeComplete) return;
    void call(async () => {
      const { data, error, response } = await api.POST("/auth/email/verify", {
        body: { email: sent.email, code },
      });
      if (error || !data) {
        onError(toApiError(response, error));
        return;
      }
      await finish(data.data);
    });
  };

  if (!sent) {
    return (
      <Box component="form" onSubmit={onRequest} noValidate>
        <Stack spacing={2}>
          <TextField
            label="Эл. почта"
            type="email"
            fullWidth
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={!!emailError}
            helperText={emailError ?? "Пришлём код для входа — пароль не нужен"}
          />
          <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 1 }} disabled={busy}>
            Получить код
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box component="form" onSubmit={onVerify} noValidate>
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Код отправлен на {sent.email}.{" "}
          <Link component="button" type="button" onClick={() => setSent(null)}>
            Другая почта
          </Link>
        </Typography>
        <TextField
          label="Код из письма"
          fullWidth
          autoFocus
          autoComplete="one-time-code"
          value={code}
          onChange={(event) =>
            setCode(event.target.value.replace(/\D/g, "").slice(0, sent.length ?? MAX_CODE))
          }
          slotProps={{ htmlInput: { inputMode: "numeric", maxLength: sent.length ?? MAX_CODE } }}
        />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={busy || !codeComplete}>
          Войти
        </Button>
        <Button disabled={busy || resendIn > 0} onClick={() => void requestCode(sent.email)}>
          {resendIn > 0 ? `Отправить ещё раз через ${resendIn} с` : "Отправить код ещё раз"}
        </Button>
      </Stack>
    </Box>
  );
}
