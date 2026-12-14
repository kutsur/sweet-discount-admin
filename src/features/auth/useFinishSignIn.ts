import { useLocation, useNavigate } from "react-router";
import type { components } from "../../api/schema.gen";
import { sessionEstablished } from "../../auth/authSlice";
import { endSession } from "../../auth/session";
import { tokenStorage } from "../../auth/tokenStorage";
import { useAppDispatch } from "../../store/hooks";

type Session = Pick<components["schemas"]["SignIn"], "access_token" | "refresh_token" | "user">;

/** Stores a fresh session — from a password or an email code — and goes where the user was headed. */
export function useFinishSignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();

  return ({ access_token, refresh_token, user }: Session) => {
    // Whoever was signed in here before — their cache and tokens go first.
    endSession();
    dispatch(sessionEstablished({ accessToken: access_token, user }));
    tokenStorage.save({ refreshToken: refresh_token, user });

    // "/" lets HomeRedirect pick the first section this role can open.
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/";
    navigate(from, { replace: true });
  };
}
