import { queryClient } from "../api/queryClient";
import { store } from "../store";
import { sessionCleared, sessionEstablished, type AuthUser } from "./authSlice";
import { USER_ACTION_LOCK_WAIT, withSessionLock } from "./sessionLock";
import { tokenStorage } from "./tokenStorage";

/**
 * Counts the sessions this tab has ended. A refresh started under one session must not
 * write its tokens into the next one (or revive one that was logged out meanwhile): it
 * compares the epoch it started with against the current one before saving anything.
 */
let epoch = 0;

export function sessionEpoch(): number {
  return epoch;
}

/**
 * The one way a session ends here — logout, a refresh the API refused, or a sign-in
 * replacing whoever was here. Drops the tokens and the whole query cache: what one
 * account saw (every guest's whole email, for an admin) must not show for the next one.
 */
export function endSession(): void {
  endLocalSession();
  tokenStorage.clear();
}

/**
 * Ends the session in this tab only — the store, the cache, the epoch — and leaves the
 * stored tokens alone. For when another tab has already changed them: it logged out, or
 * signed in as someone else, whose tokens clearing storage here would wipe out.
 */
export function endLocalSession(): void {
  epoch += 1;
  store.dispatch(sessionCleared());
  queryClient.clear();
}

/**
 * A sign-in: whoever was signed in here before goes (store, cache), and the new session is
 * written over the stored one in one step, under the session lock. Written over, not
 * removed first: other tabs of the same user would take the removal for a logout and end.
 * They see the same user and stay; tabs of another user see a stranger and end (otherTabs).
 */
export function startSession(session: {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}): Promise<void> {
  return withSessionLock(async () => {
    endLocalSession();
    store.dispatch(sessionEstablished({ accessToken: session.accessToken, user: session.user }));
    tokenStorage.save({ refreshToken: session.refreshToken, user: session.user });
  }, USER_ACTION_LOCK_WAIT);
}
