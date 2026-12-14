import { useLocation, useNavigate } from "react-router";
import type { components } from "../../api/schema.gen";
import { startSession } from "../../auth/session";

type Session = Pick<components["schemas"]["SignIn"], "access_token" | "refresh_token" | "user">;

/** Stores a fresh session — from a password or an email code — and goes where the user was headed. */
export function useFinishSignIn() {
  const navigate = useNavigate();
  const location = useLocation();

  return async ({ access_token, refresh_token, user }: Session) => {
    await startSession({ accessToken: access_token, refreshToken: refresh_token, user });

    // "/" lets HomeRedirect pick the first section this role can open.
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/";
    navigate(from, { replace: true });
  };
}
