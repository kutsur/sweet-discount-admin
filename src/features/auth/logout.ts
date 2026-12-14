import { api } from "../../api/client";
import { endSession } from "../../auth/session";
import { USER_ACTION_LOCK_WAIT, withSessionLock } from "../../auth/sessionLock";
import { tokenStorage } from "../../auth/tokenStorage";

/** Logout is idempotent server-side; past this, its answer changes nothing here. */
const LOGOUT_TIMEOUT_MS = 10_000;

export async function logout(): Promise<void> {
  // Under the session lock: no other tab is rotating the token while it is read here, and no
  // refresh's late write can put the session back after it is cleared.
  const refreshToken = await withSessionLock(async () => {
    const token = tokenStorage.load()?.refreshToken;
    endSession();
    return token;
  }, USER_ACTION_LOCK_WAIT);

  // Outside it: the request is the slow part, and needs only the token (no access token).
  if (refreshToken) {
    try {
      await api.POST("/auth/logout", {
        body: { refresh_token: refreshToken },
        signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
      });
    } catch {
      // A failed request here doesn't bring the local session back: it is already gone.
    }
  }
}
