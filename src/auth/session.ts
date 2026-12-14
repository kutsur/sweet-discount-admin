import { queryClient } from "../api/queryClient";
import { store } from "../store";
import { sessionCleared } from "./authSlice";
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
